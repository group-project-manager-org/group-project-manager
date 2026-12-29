'use client';

import { useCallback, useEffect, useState } from 'react';
import { deletePushSubscription, savePushSubscription } from '@/lib/db/push';
import { useSupabase } from '@/lib/supabaseClient';
import { USE_MOCKS } from './mocks';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

/** 'unsupported': this browser can't (on iPhone: add the site to the Home Screen first). 'unconfigured': no VAPID key. */
export type PushState = 'loading' | 'unsupported' | 'unconfigured' | 'blocked' | 'off' | 'on';

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const supported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Device (push) notifications for this browser: current state plus turn on / off. */
export function usePushNotifications() {
  const sb = useSupabase();
  const [state, setState] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supported()) return setState('unsupported');
      if (!VAPID_PUBLIC_KEY) return setState('unconfigured');
      if (Notification.permission === 'denied') return setState('blocked');
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (!cancelled) setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
    })().catch(() => !cancelled && setState('off'));
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return setState(permission === 'denied' ? 'blocked' : 'off');
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
      if (!USE_MOCKS) await savePushSubscription(sb, sub.toJSON());
      setState('on');
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }, [sb]);

  const disable = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        if (!USE_MOCKS) await deletePushSubscription(sb, sub.endpoint);
        await sub.unsubscribe();
      }
      setState('off');
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }, [sb]);

  return { state, busy, error, enable, disable };
}
