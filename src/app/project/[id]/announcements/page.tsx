'use client'

import { useState, type FormEvent } from 'react'
import { RiChat3Line, RiDeleteBinLine, RiMegaphoneLine, RiNotification3Line } from 'react-icons/ri'
import CommentsSection from '@/components/tasks/CommentsSection'
import MemberToggleList from '@/components/MemberToggleList'
import { useProjectContext, useTabStat } from '@/components/project/ProjectContext'
import { AddButton, Button, Card, ConfirmDialog, EmptyState, ErrorBanner, FIELD_CLASS, LoadingBlock, cx, timeAgo } from '@/components/ui'
import { useActor } from '@/hooks/useActor'
import { useAnnouncementApi } from '@/hooks/useAnnouncementApi'
import { useAsync } from '@/hooks/useAsync'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import { useRealtime } from '@/hooks/useRealtime'
import { ApiError } from '@/lib/api'
import type { Announcement } from '@/lib/types'

const TITLE_MAX = 120
const BODY_MAX = 4000

export default function AnnouncementsPage() {
    const { project, members, myRole } = useProjectContext()
    const actor = useActor()
    const api = useAnnouncementApi()

    const { data, loading, error, reload, setData } = useAsync(() => api.listAnnouncements(), [project.id], true)
    useTabStat(data ? `${data.length} announcement${data.length === 1 ? '' : 's'}` : null)
    useRealtime(['announcements'], reload)

    const [creating, setCreating] = useState(false)
    const [deleting, setDeleting] = useState<Announcement | null>(null)
    const [actionError, setActionError] = useState<unknown>(null)

    const nameOf = (id: string) => members.find((m) => m.user_id === id)?.display_name ?? 'Former member'

    let body
    if (error) {
        body = <ErrorBanner error={error} onRetry={reload} />
    } else if (loading && !data) {
        body = <LoadingBlock label="Loading announcements" />
    } else if (!data || data.length === 0) {
        body = !creating && (
            <EmptyState
                title="No announcements yet"
                description="Post an update for the whole group, or just the people who need it. They get a notification."
                action={<AddButton label="New announcement" onClick={() => setCreating(true)} />}
            />
        )
    } else {
        body = (
            <ul className="flex flex-col gap-4">
                {data.map((a) => {
                    const forMe = !!actor && a.user_id !== actor.user_id && (a.target_ids.length === 0 || a.target_ids.includes(actor.user_id))
                    const canDelete = a.user_id === actor?.user_id || myRole !== 'member'
                    return (
                        <li key={a.id}>
                            <Card className={cx('p-5 sm:p-6', forMe && 'border-nyx-ink')}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-lg font-semibold text-nyx-ink [overflow-wrap:anywhere]">{a.title}</h2>
                                            {forMe && (
                                                <span className="rounded-full bg-nyx-ink px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                                                    For you
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-sm text-nyx-muted">
                                            {a.user_name} · <time dateTime={a.created_at}>{timeAgo(a.created_at)}</time> ·{' '}
                                            {a.target_ids.length === 0 ? 'To everyone' : `To ${a.target_ids.map(nameOf).join(', ')}`}
                                        </p>
                                    </div>
                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => setDeleting(a)}
                                            aria-label={`Delete announcement "${a.title}"`}
                                            className="shrink-0 rounded-full p-2 text-nyx-muted transition-colors hover:bg-nyx-card-alt hover:text-nyx-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                                        >
                                            <RiDeleteBinLine size={18} aria-hidden />
                                        </button>
                                    )}
                                </div>
                                <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-nyx-text [overflow-wrap:anywhere]">{a.body}</p>
                                <Replies
                                    announcement={a}
                                    canDeleteAny={myRole !== 'member'}
                                    onCountChange={(reply_count) =>
                                        setData((prev) => prev?.map((x) => (x.id === a.id ? { ...x, reply_count } : x)) ?? prev)
                                    }
                                />
                            </Card>
                        </li>
                    )
                })}
            </ul>
        )
    }

    return (
        <>
            <div className="mb-6 flex flex-col gap-4">
                <PushCard />
                {data && data.length > 0 && !creating && (
                    <div>
                        <AddButton label="New announcement" onClick={() => setCreating(true)} />
                    </div>
                )}
            </div>
            <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} className="mb-4" />

            {creating && actor && (
                <Composer
                    onCancel={() => setCreating(false)}
                    onPost={async (input) => {
                        const a = await api.createAnnouncement(input, actor)
                        setData((prev) => [a, ...(prev ?? [])])
                        setCreating(false)
                        // Device notifications are a bonus: the post and the in-app notification already happened.
                        api.sendPush(a.id).catch((e) => {
                            if (!(e instanceof ApiError && e.status === 503)) setActionError(e)
                        })
                    }}
                />
            )}

            {body}

            <ConfirmDialog
                open={deleting !== null}
                title="Delete announcement?"
                message="It will be removed for everyone in the project."
                confirmLabel="Delete announcement"
                onConfirm={async () => {
                    if (!deleting) return
                    await api.deleteAnnouncement(deleting.id)
                    setData((prev) => prev?.filter((a) => a.id !== deleting.id) ?? prev)
                }}
                onCancel={() => setDeleting(null)}
            />
        </>
    )
}

function Composer({
    onCancel,
    onPost,
}: {
    onCancel: () => void
    onPost: (input: { title: string; body: string; target_ids: string[] }) => Promise<void>
}) {
    const { members } = useProjectContext()
    const actor = useActor()
    const others = members.filter((m) => m.user_id !== actor?.user_id)
    const [title, setTitle] = useState('')
    const [text, setText] = useState('')
    const [targets, setTargets] = useState<string[]>([])
    const [fieldError, setFieldError] = useState<string | null>(null)
    const [error, setError] = useState<unknown>(null)
    const [saving, setSaving] = useState(false)

    async function submit(e: FormEvent) {
        e.preventDefault()
        if (!title.trim()) return setFieldError('Give the announcement a title.')
        if (!text.trim()) return setFieldError('Write a message.')
        setSaving(true)
        setError(null)
        try {
            await onPost({ title, body: text, target_ids: targets })
        } catch (err) {
            setError(err)
            setSaving(false)
        }
    }

    const everyone = targets.length === 0

    return (
        <Card className="mb-6 p-5 sm:p-6">
            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-nyx-ink">
                    <RiMegaphoneLine aria-hidden size={20} /> New announcement
                </h2>
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="ann-title" className="text-sm font-medium text-nyx-text">Title</label>
                    <input
                        id="ann-title"
                        autoFocus
                        value={title}
                        maxLength={TITLE_MAX}
                        onChange={(e) => (setTitle(e.target.value), setFieldError(null))}
                        placeholder="eg: Meeting moved to Thursday"
                        className={FIELD_CLASS}
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="ann-body" className="text-sm font-medium text-nyx-text">Message</label>
                    <textarea
                        id="ann-body"
                        rows={4}
                        value={text}
                        maxLength={BODY_MAX}
                        onChange={(e) => (setText(e.target.value), setFieldError(null))}
                        className={cx(FIELD_CLASS, 'resize-y')}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-nyx-text">
                        Send to <span className="font-normal text-nyx-muted">(everyone in the project can still read it)</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={everyone}
                            onClick={() => setTargets([])}
                            className={cx(
                                'inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-1',
                                everyone ? 'border-nyx-ink bg-nyx-ink text-white' : 'border-nyx-border bg-white text-nyx-text hover:border-nyx-ink',
                            )}
                        >
                            Everyone
                        </button>
                        <MemberToggleList label="Send to specific people" members={others} selected={targets} onChange={setTargets} />
                    </div>
                </div>
                {fieldError && <p className="text-xs text-nyx-danger">{fieldError}</p>}
                <ErrorBanner error={error} />
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
                    <Button type="submit" loading={saving}>Post announcement</Button>
                </div>
            </form>
        </Card>
    )
}

/** Turn device notifications on or off for this browser. Hidden when the server isn't set up for them. */
function PushCard() {
    const { state, busy, error, enable, disable } = usePushNotifications()
    if (state === 'loading' || state === 'unconfigured') return null

    const text = {
        on: 'Device notifications are on for this browser.',
        off: 'Get a phone or desktop notification when an announcement is for you.',
        blocked: 'Notifications are blocked for this site. Allow them in your browser settings, then reload.',
        unsupported: "This browser can't show device notifications. On iPhone, tap Share, then Add to Home Screen, and open the app from there.",
    }[state]

    return (
        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm text-nyx-text">
                <RiNotification3Line aria-hidden size={18} className="mt-0.5 shrink-0" />
                {text}
            </p>
            {state === 'off' && <Button size="md" loading={busy} onClick={() => void enable()}>Turn on</Button>}
            {state === 'on' && <Button size="md" variant="ghost" loading={busy} onClick={() => void disable()}>Turn off</Button>}
            {!!error && <ErrorBanner error={error} />}
        </Card>
    )
}

/** Reply count toggle; the thread loads when opened. */
function Replies({
    announcement: a,
    canDeleteAny,
    onCountChange,
}: {
    announcement: Announcement
    canDeleteAny: boolean
    onCountChange: (count: number) => void
}) {
    const api = useAnnouncementApi()
    const { members } = useProjectContext()
    const [open, setOpen] = useState(false)
    const membersById = new Map(members.map((m) => [m.user_id, m]))

    return (
        <div className="mt-4 border-t border-nyx-border pt-3">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls={`announcement-${a.id}-replies`}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-nyx-muted transition-colors hover:bg-nyx-card-alt hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
            >
                <RiChat3Line aria-hidden size={16} />
                {a.reply_count === 0 ? 'Reply' : `${a.reply_count} ${a.reply_count === 1 ? 'reply' : 'replies'}`}
            </button>
            {open && (
                <div id={`announcement-${a.id}-replies`} className="mt-3">
                    <CommentsSection
                        threadId={a.id}
                        load={() => api.listReplies(a.id)}
                        add={(content, actor) => api.addReply(a.id, content, actor)}
                        remove={api.deleteReply}
                        realtimeTable="announcements"
                        noun="reply"
                        membersById={membersById}
                        canDeleteAny={canDeleteAny}
                        onCountChange={onCountChange}
                    />
                </div>
            )}
        </div>
    )
}
