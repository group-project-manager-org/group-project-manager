import type { SupabaseClient } from '@supabase/supabase-js';
import { toDbError } from './errors';

/** Saves this browser's push subscription for the signed-in user (moves it over if someone else had it). */
export async function savePushSubscription(sb: SupabaseClient, sub: PushSubscriptionJSON): Promise<void> {
  const { endpoint, keys } = sub;
  if (!endpoint || !keys?.p256dh || !keys?.auth) throw new Error('The browser returned an incomplete push subscription');
  const { error } = await sb.rpc('save_push_subscription', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth });
  if (error) throw toDbError(error);
}

/** Forgets this browser (own rows only, RLS). */
export async function deletePushSubscription(sb: SupabaseClient, endpoint: string): Promise<void> {
  const { error } = await sb.from('push_subscriptions').delete().eq('endpoint', endpoint);
  if (error) throw toDbError(error);
}
