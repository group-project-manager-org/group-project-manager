import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { sendNotification, setVapidDetails } from 'web-push';
import { createServerSupabase } from '@/lib/supabaseServer';

const FRESH_MS = 10 * 60 * 1000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * POST /api/announcements/[id]/push -> { sent }. Sends a device notification to everyone the announcement
 * targets (or every member) who turned device notifications on. Only the author, only once, only within
 * 10 minutes of posting, so it can't be used to spam people.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return fail('You must be signed in', 401);

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return fail('Invalid announcement id', 400);

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!publicKey || !privateKey || !secret) return fail('Device notifications are not set up on this server', 503);

  // As the caller: RLS hides announcements from non-members.
  const sb = await createServerSupabase();
  const { data: a, error } = await sb
    .from('announcements')
    .select('id, project_id, user_id, title, body, target_ids, created_at, projects(project_name)')
    .eq('id', id)
    .maybeSingle();
  if (error) return fail(error.message, 500);
  if (!a) return fail('Announcement not found', 404);
  if (a.user_id !== userId) return fail('Only the author can send this', 403);
  if (Date.now() - new Date(a.created_at).getTime() > FRESH_MS) return fail('Too late to send notifications for this', 409);

  let recipients: string[] = a.target_ids;
  if (recipients.length === 0) {
    const { data: members, error: mErr } = await sb.from('project_members').select('user_id').eq('project_id', a.project_id);
    if (mErr) return fail(mErr.message, 500);
    recipients = members.map((m) => m.user_id);
  }
  recipients = recipients.filter((r) => r !== userId);

  // Secret key = service role: bypasses RLS. Server only; used to claim the send once and read other people's devices.
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, { auth: { persistSession: false } });
  const { data: claimed, error: claimErr } = await admin
    .from('announcements')
    .update({ pushed_at: new Date().toISOString() })
    .eq('id', id)
    .is('pushed_at', null)
    .select('id');
  if (claimErr) return fail(claimErr.message, 500);
  if (!claimed?.length) return fail('Notifications were already sent for this', 409);
  if (recipients.length === 0) return NextResponse.json({ sent: 0 });

  const { data: subs, error: sErr } = await admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .in('user_id', recipients);
  if (sErr) return fail(sErr.message, 500);

  setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:notifications@example.com', publicKey, privateKey);
  const project = a.projects as unknown as { project_name: string | null } | null;
  const payload = JSON.stringify({
    title: `${project?.project_name ?? 'Announcement'}: ${a.title}`,
    body: a.body.length > 180 ? `${a.body.slice(0, 177)}…` : a.body,
    url: `/project/${a.project_id}/announcements`,
    tag: `announcement-${a.id}`,
  });

  let sent = 0;
  const gone: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(s.endpoint); // the browser unsubscribed
        else console.error('Push failed:', status, (e as Error).message);
      }
    }),
  );
  if (gone.length) await admin.from('push_subscriptions').delete().in('endpoint', gone);

  return NextResponse.json({ sent });
}
