/** Mocks for src/lib/db/announcements.ts (NEXT_PUBLIC_USE_MOCKS=1). */
import type { Actor, Announcement, AnnouncementReply, ID, Member } from '@/lib/types';
import { delay, me } from './mocks';

const byProject = new Map<ID, Announcement[]>();
const repliesByAnnouncement = new Map<ID, AnnouncementReply[]>();
let nextId = 900_000;
const iso = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();

function seed(projectId: ID, members: Member[], actor: Actor | null): Announcement[] {
  const who = (i: number) => members[i % Math.max(1, members.length)] ?? { ...me(actor) };
  const mk = (i: number, title: string, body: string, targets: number[], hoursAgo: number): Announcement => ({
    id: ++nextId,
    project_id: projectId,
    user_id: who(i).user_id,
    user_name: who(i).display_name,
    title,
    body,
    target_ids: targets.map((t) => who(t).user_id),
    created_at: iso(hoursAgo),
    reply_count: 0,
  });
  const list = [
    mk(1, 'Meeting moved to Thursday 3pm', 'Same room as last week. Bring your section drafts so we can stitch them together.', [], 3),
    mk(0, 'Slides need your part by Friday', 'Can you two drop your slides in the Files tab by Friday night? I will merge them over the weekend.', [2, 3], 20),
    mk(2, 'Brief updated', 'The brief now asks for a 2-page appendix. I added it to the Files tab.', [], 50),
  ];
  const reply = (i: number, content: string, hoursAgo: number): AnnouncementReply => ({
    id: ++nextId,
    announcement_id: list[0].id,
    user_id: who(i).user_id,
    user_name: who(i).display_name,
    content,
    created_at: iso(hoursAgo),
  });
  repliesByAnnouncement.set(list[0].id, [reply(0, 'Works for me, see you there.', 2.5), reply(2, 'I might be 10 minutes late.', 2)]);
  list[0].reply_count = 2;
  return list;
}

function list(projectId: ID, members: Member[], actor: Actor | null): Announcement[] {
  let l = byProject.get(projectId);
  if (!l) {
    l = seed(projectId, members, actor);
    byProject.set(projectId, l);
  }
  return l;
}

export async function mockListAnnouncements(projectId: ID, members: Member[], actor: Actor | null): Promise<Announcement[]> {
  await delay();
  return list(projectId, members, actor).map((a) => ({ ...a }));
}

export async function mockCreateAnnouncement(
  projectId: ID,
  input: { title: string; body: string; target_ids: string[] },
  actor: Actor,
  members: Member[],
): Promise<Announcement> {
  await delay(250);
  if (input.target_ids.some((t) => !members.some((m) => m.user_id === t))) {
    throw new Error('Announcements can only be sent to project members');
  }
  const a: Announcement = {
    id: ++nextId,
    project_id: projectId,
    user_id: actor.user_id,
    user_name: actor.display_name,
    title: input.title.trim(),
    body: input.body.trim(),
    target_ids: input.target_ids,
    created_at: new Date().toISOString(),
    reply_count: 0,
  };
  list(projectId, members, actor).unshift(a);
  return { ...a };
}

export async function mockDeleteAnnouncement(id: ID): Promise<void> {
  await delay(200);
  for (const l of byProject.values()) {
    const i = l.findIndex((a) => a.id === id);
    if (i >= 0) l.splice(i, 1);
  }
}

function findAnnouncement(id: ID): Announcement | undefined {
  for (const l of byProject.values()) {
    const a = l.find((x) => x.id === id);
    if (a) return a;
  }
}

export async function mockListReplies(announcementId: ID): Promise<AnnouncementReply[]> {
  await delay();
  return (repliesByAnnouncement.get(announcementId) ?? []).map((r) => ({ ...r }));
}

export async function mockAddReply(announcementId: ID, content: string, actor: Actor): Promise<AnnouncementReply> {
  await delay(200);
  const r: AnnouncementReply = {
    id: ++nextId,
    announcement_id: announcementId,
    user_id: actor.user_id,
    user_name: actor.display_name,
    content: content.trim(),
    created_at: new Date().toISOString(),
  };
  repliesByAnnouncement.set(announcementId, [...(repliesByAnnouncement.get(announcementId) ?? []), r]);
  const a = findAnnouncement(announcementId);
  if (a) a.reply_count += 1;
  return { ...r };
}

export async function mockDeleteReply(replyId: ID): Promise<void> {
  await delay(200);
  for (const [announcementId, l] of repliesByAnnouncement) {
    if (!l.some((r) => r.id === replyId)) continue;
    repliesByAnnouncement.set(announcementId, l.filter((r) => r.id !== replyId));
    const a = findAnnouncement(announcementId);
    if (a) a.reply_count -= 1;
  }
}
