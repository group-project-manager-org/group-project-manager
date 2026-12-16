'use client';

import { useMemo } from 'react';
import { useProjectContext } from '@/components/project/ProjectContext';
import {
  createFolder,
  deleteFile,
  deleteFolder,
  getDownloadUrl,
  listFiles,
  listFolders,
  moveFile,
  renameFolder,
  uploadFile,
} from '@/lib/db/files';
import { useSupabase } from '@/lib/supabaseClient';
import type { Actor, Folder, ID, ProjectFile } from '@/lib/types';
import { USE_MOCKS } from './mocks';
import * as m from './mockFiles';

/** File calls for the current project (mocked when NEXT_PUBLIC_USE_MOCKS=1). */
export function useFileApi() {
  const sb = useSupabase();
  const { project, members } = useProjectContext();

  return useMemo(
    () => ({
      listFiles: () => (USE_MOCKS ? m.mockListFiles(project.id, members) : listFiles(sb, project.id)),
      uploadFile: (file: File, a: Actor, folderId: ID | null) =>
        USE_MOCKS ? m.mockUploadFile(project.id, file, a, members, folderId) : uploadFile(sb, project.id, file, a, folderId),
      getDownloadUrl: (file: ProjectFile) => (USE_MOCKS ? m.mockGetDownloadUrl(file) : getDownloadUrl(sb, file)),
      deleteFile: (file: ProjectFile) => (USE_MOCKS ? m.mockDeleteFile(file) : deleteFile(sb, file)),
      moveFile: (file: ProjectFile, folderId: ID | null) => (USE_MOCKS ? m.mockMoveFile(file, folderId) : moveFile(sb, file, folderId)),
      listFolders: () => (USE_MOCKS ? m.mockListFolders(project.id) : listFolders(sb, project.id)),
      createFolder: (name: string, parentId: ID | null, a: Actor) =>
        USE_MOCKS ? m.mockCreateFolder(project.id, name, parentId, a) : createFolder(sb, project.id, name, parentId),
      renameFolder: (folder: Folder, name: string) =>
        USE_MOCKS ? m.mockRenameFolder(folder, name) : renameFolder(sb, folder, name),
      deleteFolder: (folder: Folder) => (USE_MOCKS ? m.mockDeleteFolder(folder) : deleteFolder(sb, folder)),
    }),
    [sb, project.id, members],
  );
}
