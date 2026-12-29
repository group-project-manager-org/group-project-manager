'use client';

import { useMemo } from 'react';
import { useProjectContext } from '@/components/project/ProjectContext';
import { sendAnnouncementPush } from '@/lib/api';
import {
  addAnnouncementReply,
  createAnnouncement,
  deleteAnnouncement,
  deleteAnnouncementReply,
  listAnnouncementReplies,
  listAnnouncements,
} from '@/lib/db/announcements';
import { useSupabase } from '@/lib/supabaseClient';
import type { Actor, ID } from '@/lib/types';
import { useActor } from './useActor';
import { USE_MOCKS } from './mocks';
import * as m from './mockAnnouncements';

/** Announcement calls for the current project (mocked when NEXT_PUBLIC_USE_MOCKS=1). */
export function useAnnouncementApi() {
  const sb = useSupabase();
  const actor = useActor();
  const { project, members } = useProjectContext();

  return useMemo(
    () => ({
      listAnnouncements: () =>
        USE_MOCKS ? m.mockListAnnouncements(project.id, members, actor) : listAnnouncements(sb, project.id),
      createAnnouncement: (input: { title: string; body: string; target_ids: string[] }, a: Actor) =>
        USE_MOCKS ? m.mockCreateAnnouncement(project.id, input, a, members) : createAnnouncement(sb, project.id, input, a),
      deleteAnnouncement: (id: ID) => (USE_MOCKS ? m.mockDeleteAnnouncement(id) : deleteAnnouncement(sb, id)),
      listReplies: (id: ID) => (USE_MOCKS ? m.mockListReplies(id) : listAnnouncementReplies(sb, id)),
      addReply: (id: ID, content: string, a: Actor) =>
        USE_MOCKS ? m.mockAddReply(id, content, a) : addAnnouncementReply(sb, id, content, a),
      deleteReply: (id: ID) => (USE_MOCKS ? m.mockDeleteReply(id) : deleteAnnouncementReply(sb, id)),
      sendPush: (id: ID) => (USE_MOCKS ? Promise.resolve({ sent: 0 }) : sendAnnouncementPush(id)),
    }),
    [sb, actor, project.id, members],
  );
}
