'use client'

import { useState, type FormEvent } from 'react'
import {
    RiArrowRightSLine,
    RiDeleteBinLine,
    RiDownload2Line,
    RiFolder3Fill,
    RiFolderTransferLine,
    RiPencilLine,
} from 'react-icons/ri'
import DropZone from '@/components/files/DropZone'
import FileIcon from '@/components/files/FileIcon'
import { useProjectContext, useTabStat } from '@/components/project/ProjectContext'
import {
    AddButton,
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    ErrorBanner,
    LoadingBlock,
    Modal,
    Spinner,
    cx,
    errorMessage,
    formatBytes,
    timeAgo,
} from '@/components/ui'
import { useActor } from '@/hooks/useActor'
import { useAsync } from '@/hooks/useAsync'
import { useRealtime } from '@/hooks/useRealtime'
import { useFileApi } from '@/hooks/useFileApi'
import { MAX_FILE_BYTES } from '@/lib/db/files'
import type { Folder, ID, ProjectFile } from '@/lib/types'

interface Upload {
    key: string
    name: string
    size: number
}

const ICON_BUTTON =
    'rounded-lg p-2 text-nyx-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink disabled:opacity-40'

/** Folders from the top level down to `id`. */
function pathTo(id: ID | null, folders: Folder[]): Folder[] {
    const byId = new Map(folders.map((f) => [f.id, f]))
    const path: Folder[] = []
    for (let f = id === null ? undefined : byId.get(id); f; f = f.parent_id === null ? undefined : byId.get(f.parent_id)) {
        path.unshift(f)
        if (path.length > 50) break // guard against bad data; the DB can't make cycles
    }
    return path
}

export default function FilesPage() {
    const { project, myRole } = useProjectContext()
    const actor = useActor()
    const api = useFileApi()

    const { data: files, loading, error, reload, setData } = useAsync(() => api.listFiles(), [project.id], true)
    const folderState = useAsync(() => api.listFolders(), [project.id], true)
    const folders = folderState.data ?? []
    // Whole-project totals, not just the open folder.
    useTabStat(
        files && folderState.data
            ? `${folders.length} folder${folders.length === 1 ? '' : 's'}, ${files.length} file${files.length === 1 ? '' : 's'}`
            : null,
    )
    useRealtime(['files'], () => {
        void reload()
        void folderState.reload()
    })

    // The folder being viewed; null is the top level.
    const [currentId, setCurrentId] = useState<ID | null>(null)
    const [uploads, setUploads] = useState<Upload[]>([])
    const [uploadErrors, setUploadErrors] = useState<string[]>([])
    const [deleting, setDeleting] = useState<ProjectFile | null>(null)
    const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null)
    const [moving, setMoving] = useState<ProjectFile | null>(null)
    const [downloadingId, setDownloadingId] = useState<ID | null>(null)
    const [actionError, setActionError] = useState<unknown>(null)
    const [newFolderOpen, setNewFolderOpen] = useState(false)
    const [renamingId, setRenamingId] = useState<ID | null>(null)

    // If the open folder disappears (deleted elsewhere), fall back to the top level.
    const current = currentId === null ? null : folders.find((f) => f.id === currentId) ?? null
    const viewId = current?.id ?? null
    const breadcrumbs = pathTo(viewId, folders)
    const subfolders = folders.filter((f) => f.parent_id === viewId)
    const here = (files ?? []).filter((f) => (f.folder_id ?? null) === viewId)
    const countIn = (id: ID) =>
        folders.filter((f) => f.parent_id === id).length + (files ?? []).filter((f) => f.folder_id === id).length

    async function handleFiles(picked: File[]) {
        if (!actor) return
        const tooBig = picked.filter((f) => f.size > MAX_FILE_BYTES)
        const ok = picked.filter((f) => f.size <= MAX_FILE_BYTES)
        setUploadErrors(tooBig.map((f) => `"${f.name}" is ${formatBytes(f.size)}; the limit is ${formatBytes(MAX_FILE_BYTES)}.`))
        const target = viewId // keep uploads in the folder they were dropped into, even if the user navigates away

        // Upload one at a time so a slow connection isn't swamped.
        for (const file of ok) {
            const key = `${file.name}-${file.size}-${Math.random()}`
            setUploads((u) => [...u, { key, name: file.name, size: file.size }])
            try {
                const row = await api.uploadFile(file, actor, target)
                setData((prev) => [row, ...(prev ?? [])])
            } catch (e) {
                setUploadErrors((errs) => [...errs, `"${file.name}" failed to upload: ${errorMessage(e)}`])
            } finally {
                setUploads((u) => u.filter((x) => x.key !== key))
            }
        }
    }

    async function download(file: ProjectFile) {
        // Open the tab synchronously (inside the click) so pop-up blockers allow it,
        // then point it at the signed URL once we have it.
        const tab = window.open('', '_blank')
        setDownloadingId(file.id)
        try {
            const url = await api.getDownloadUrl(file)
            if (tab) {
                tab.opener = null
                tab.location.href = url
            } else {
                window.location.href = url
            }
        } catch (e) {
            tab?.close()
            setActionError(e)
        } finally {
            setDownloadingId(null)
        }
    }

    async function move(file: ProjectFile, folderId: ID | null) {
        const row = await api.moveFile(file, folderId)
        setData((prev) => prev?.map((f) => (f.id === row.id ? row : f)) ?? prev)
    }

    const anyError = error ?? folderState.error
    let list
    if (anyError) {
        list = (
            <ErrorBanner
                error={anyError}
                onRetry={() => {
                    void reload()
                    void folderState.reload()
                }}
            />
        )
    } else if ((loading && !files) || (folderState.loading && !folderState.data)) {
        list = <LoadingBlock label="Loading files" />
    } else if (subfolders.length === 0 && here.length === 0 && uploads.length === 0) {
        list =
            viewId === null ? (
                <EmptyState title="No files yet" description="Upload the brief, drafts and anything else the group needs." />
            ) : (
                <EmptyState title="This folder is empty" description="Drop files above to upload them here." />
            )
    } else {
        list = (
            <Card className="divide-y divide-nyx-border overflow-hidden">
                {subfolders.map((folder) => {
                    const count = countIn(folder.id)
                    // Same rule for rename and delete: the folder's creator or the owner.
                    const canDelete = folder.user_id === actor?.user_id || myRole === 'owner'
                    if (renamingId === folder.id) {
                        return (
                            <div key={folder.id} className="px-4 py-3">
                                <FolderNameForm
                                    initial={folder.name}
                                    submitLabel="Rename"
                                    onCancel={() => setRenamingId(null)}
                                    onSubmit={async (name) => {
                                        const row = await api.renameFolder(folder, name)
                                        folderState.setData((prev) => prev?.map((f) => (f.id === row.id ? row : f)) ?? prev)
                                        setRenamingId(null)
                                    }}
                                />
                            </div>
                        )
                    }
                    return (
                        <div key={folder.id} className="flex items-center gap-1 pr-4">
                            <button
                                type="button"
                                onClick={() => setCurrentId(folder.id)}
                                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-nyx-tone-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-nyx-ink"
                            >
                                <RiFolder3Fill size={22} aria-hidden className="shrink-0 text-nyx-ink" />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold" title={folder.name}>
                                        {folder.name}
                                    </span>
                                    <span className="font-geist-mono text-[11px] text-nyx-muted">
                                        {count === 0 ? 'Empty' : `${count} item${count === 1 ? '' : 's'}`}
                                    </span>
                                </span>
                                <RiArrowRightSLine size={18} aria-hidden className="shrink-0 text-nyx-muted" />
                            </button>
                            {canDelete && (
                                <button
                                    type="button"
                                    onClick={() => setRenamingId(folder.id)}
                                    aria-label={`Rename folder ${folder.name}`}
                                    title="Rename"
                                    className={`${ICON_BUTTON} hover:bg-nyx-tone-1 hover:text-nyx-ink`}
                                >
                                    <RiPencilLine size={18} aria-hidden />
                                </button>
                            )}
                            {canDelete && (
                                <button
                                    type="button"
                                    onClick={() => setDeletingFolder(folder)}
                                    aria-label={`Delete folder ${folder.name}`}
                                    title={count ? 'Empty the folder to delete it' : 'Delete folder'}
                                    className={`${ICON_BUTTON} hover:bg-nyx-danger/15 hover:text-nyx-danger`}
                                >
                                    <RiDeleteBinLine size={18} aria-hidden />
                                </button>
                            )}
                        </div>
                    )
                })}
                {uploads.map((u) => (
                    <div key={u.key} className="flex items-center gap-3 px-4 py-3 text-sm text-nyx-muted">
                        <Spinner size="sm" label={`Uploading ${u.name}`} />
                        <span className="min-w-0 flex-1 truncate">{u.name}</span>
                        <span className="font-geist-mono text-xs">{formatBytes(u.size)} · uploading…</span>
                    </div>
                ))}
                {here.map((f) => {
                    const canDelete = f.user_id === actor?.user_id || myRole === 'owner'
                    return (
                        <div key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:flex-nowrap">
                            <FileIcon fileName={f.file_name} mime={f.mime_type} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm text-nyx-text" title={f.file_name}>
                                    {f.file_name}
                                </p>
                                <p className="font-geist-mono text-[11px] text-nyx-muted">
                                    {formatBytes(f.size_bytes)} · {f.user_name} · <time dateTime={f.created_at}>{timeAgo(f.created_at)}</time>
                                </p>
                            </div>
                            <div className="ml-auto flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => void download(f)}
                                    disabled={downloadingId === f.id}
                                    aria-label={`Download ${f.file_name}`}
                                    title="Download"
                                    className={`${ICON_BUTTON} hover:bg-nyx-tone-1 hover:text-nyx-ink`}
                                >
                                    {downloadingId === f.id ? <Spinner size="sm" /> : <RiDownload2Line size={18} aria-hidden />}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMoving(f)}
                                    aria-label={`Move ${f.file_name} to a folder`}
                                    title="Move to folder"
                                    className={`${ICON_BUTTON} hover:bg-nyx-tone-1 hover:text-nyx-ink`}
                                >
                                    <RiFolderTransferLine size={18} aria-hidden />
                                </button>
                                {canDelete && (
                                    <button
                                        type="button"
                                        onClick={() => setDeleting(f)}
                                        aria-label={`Delete ${f.file_name}`}
                                        title="Delete"
                                        className={`${ICON_BUTTON} hover:bg-nyx-danger/15 hover:text-nyx-danger`}
                                    >
                                        <RiDeleteBinLine size={18} aria-hidden />
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </Card>
        )
    }

    return (
        <div className="flex flex-col gap-5">
            <DropZone onFiles={(f) => void handleFiles(f)} disabled={!actor} maxLabel={formatBytes(MAX_FILE_BYTES)} />
            {uploadErrors.length > 0 && (
                <ErrorBanner error={uploadErrors.join(' ')} onDismiss={() => setUploadErrors([])} />
            )}
            <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav aria-label="Folder path" className="min-w-0">
                    <ol className="flex flex-wrap items-center gap-1 text-sm">
                        <li>
                            <Crumb label="All files" active={viewId === null} onClick={() => setCurrentId(null)} />
                        </li>
                        {breadcrumbs.map((f) => (
                            <li key={f.id} className="flex items-center gap-1">
                                <RiArrowRightSLine aria-hidden className="text-nyx-muted" />
                                <Crumb label={f.name} active={f.id === viewId} onClick={() => setCurrentId(f.id)} />
                            </li>
                        ))}
                    </ol>
                </nav>
                {!newFolderOpen && actor && <AddButton label="New folder" onClick={() => setNewFolderOpen(true)} />}
            </div>

            {newFolderOpen && actor && (
                <FolderNameForm
                    submitLabel="Create folder"
                    onCancel={() => setNewFolderOpen(false)}
                    onSubmit={async (name) => {
                        const folder = await api.createFolder(name, viewId, actor)
                        folderState.setData((prev) => [...(prev ?? []), folder])
                        setNewFolderOpen(false)
                    }}
                />
            )}

            {list}

            <ConfirmDialog
                open={deleting !== null}
                title="Delete file?"
                message={deleting ? `"${deleting.file_name}" will be deleted for everyone in the project.` : undefined}
                confirmLabel="Delete file"
                onConfirm={async () => {
                    if (!deleting) return
                    await api.deleteFile(deleting)
                    setData((prev) => prev?.filter((f) => f.id !== deleting.id) ?? prev)
                }}
                onCancel={() => setDeleting(null)}
            />
            <ConfirmDialog
                open={deletingFolder !== null}
                title="Delete folder?"
                message={deletingFolder ? `"${deletingFolder.name}" will be deleted. Only empty folders can be deleted.` : undefined}
                confirmLabel="Delete folder"
                onConfirm={async () => {
                    if (!deletingFolder) return
                    await api.deleteFolder(deletingFolder)
                    folderState.setData((prev) => prev?.filter((f) => f.id !== deletingFolder.id) ?? prev)
                }}
                onCancel={() => setDeletingFolder(null)}
            />
            <MoveDialog
                file={moving}
                folders={folders}
                onMove={move}
                onClose={() => setMoving(null)}
            />
        </div>
    )
}

function Crumb({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={cx(
                'max-w-[14rem] truncate rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink',
                active ? 'font-semibold text-nyx-ink' : 'text-nyx-muted hover:text-nyx-ink hover:underline',
            )}
        >
            {label}
        </button>
    )
}

/** Name input for creating or renaming a folder. */
function FolderNameForm({
    initial = '',
    submitLabel,
    onSubmit,
    onCancel,
}: {
    initial?: string
    submitLabel: string
    onSubmit: (name: string) => Promise<void>
    onCancel: () => void
}) {
    const [name, setName] = useState(initial)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<unknown>(null)

    async function submit(e: FormEvent) {
        e.preventDefault()
        if (!name.trim()) return setError('Give the folder a name.')
        setSaving(true)
        setError(null)
        try {
            await onSubmit(name)
        } catch (err) {
            setError(err)
            setSaving(false)
        }
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
                <input
                    autoFocus
                    aria-label="Folder name"
                    placeholder="Folder name, e.g. Drafts"
                    maxLength={100}
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value)
                        setError(null)
                    }}
                    onKeyDown={(e) => e.key === 'Escape' && onCancel()}
                    className="min-w-0 flex-1 rounded-lg border border-nyx-border bg-nyx-bg px-3 py-2 text-sm text-nyx-text placeholder:text-nyx-muted outline-none focus:border-nyx-ink"
                />
                <Button variant="ghost" size="md" onClick={onCancel} disabled={saving}>
                    Cancel
                </Button>
                <Button type="submit" size="md" loading={saving}>
                    {submitLabel}
                </Button>
            </div>
            <ErrorBanner error={error} />
        </form>
    )
}

function MoveDialog({
    file,
    folders,
    onMove,
    onClose,
}: {
    file: ProjectFile | null
    folders: Folder[]
    onMove: (file: ProjectFile, folderId: ID | null) => Promise<void>
    onClose: () => void
}) {
    const [busyId, setBusyId] = useState<ID | 'top' | null>(null)
    const [error, setError] = useState<unknown>(null)

    // Every folder with its full path, sorted so siblings sit together.
    const options = folders
        .map((f) => ({ id: f.id, label: pathTo(f.id, folders).map((p) => p.name).join(' / ') }))
        .sort((a, b) => a.label.localeCompare(b.label))

    async function pick(folderId: ID | null) {
        if (!file) return
        setBusyId(folderId ?? 'top')
        setError(null)
        try {
            await onMove(file, folderId)
            setBusyId(null)
            onClose()
        } catch (e) {
            setError(e)
            setBusyId(null)
        }
    }

    const row = (key: string, label: string, folderId: ID | null) => {
        const isCurrent = (file?.folder_id ?? null) === folderId
        return (
            <li key={key}>
                <button
                    type="button"
                    disabled={isCurrent || busyId !== null}
                    onClick={() => void pick(folderId)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-nyx-tone-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
                >
                    <RiFolder3Fill aria-hidden className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {isCurrent && <span className="font-geist-mono text-[11px] text-nyx-muted">current</span>}
                    {busyId === (folderId ?? 'top') && <Spinner size="sm" />}
                </button>
            </li>
        )
    }

    return (
        <Modal
            open={file !== null}
            onClose={() => {
                setError(null)
                onClose()
            }}
            title={file ? `Move "${file.file_name}"` : 'Move file'}
            dismissible={busyId === null}
        >
            <div className="flex flex-col gap-3">
                <ul className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
                    {row('top', 'All files (top level)', null)}
                    {options.map((o) => row(String(o.id), o.label, o.id))}
                </ul>
                {options.length === 0 && (
                    <p className="text-sm text-nyx-muted">No folders yet. Create one with &ldquo;New folder&rdquo;.</p>
                )}
                <ErrorBanner error={error} />
            </div>
        </Modal>
    )
}
