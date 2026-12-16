'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { RiArrowLeftLine } from 'react-icons/ri'
import AppNav from '@/components/AppNav'
import MemberPicker from '@/components/MemberPicker'
import ProjectForm from '@/components/ProjectForm'
import { Button, LoadingBlock, errorMessage } from '@/components/ui'
import { useActor } from '@/hooks/useActor'
import { useProjectActions } from '@/hooks/useProjectActions'
import type { UserSearchResult } from '@/lib/api'
import type { ID } from '@/lib/types'

export default function AddGroupAssignmentPage() {
    const router = useRouter()
    const actor = useActor()
    const { createProject, inviteByEmail } = useProjectActions()
    const [people, setPeople] = useState<UserSearchResult[]>([])
    // Set when the project was created but some invites failed, so the user sees why before moving on.
    const [failed, setFailed] = useState<{ projectId: ID; errors: { name: string; message: string }[] } | null>(null)

    return (
        <main className="min-h-screen text-nyx-text">
            <AppNav />
            <section className="mx-auto flex max-w-2xl flex-col gap-8 px-6 pb-16 pt-6">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 self-start rounded-lg font-geist-mono text-sm text-nyx-muted transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                >
                    <RiArrowLeftLine aria-hidden />
                    All projects
                </Link>

                <div className="space-y-2">
                    <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">New Group Assignment</h1>
                    <p className="text-nyx-muted">
                        Fill in the details and invite your group. Each person gets a notification to accept or decline.
                    </p>
                </div>

                {failed ? (
                    <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-nyx-border bg-nyx-card-alt p-6">
                        <p className="font-semibold">The assignment was created, but some invites didn&apos;t send:</p>
                        <ul className="flex flex-col gap-1 text-sm">
                            {failed.errors.map((f) => (
                                <li key={f.name}>
                                    <span className="font-semibold">{f.name}</span>: <span className="text-nyx-danger">{f.message}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-sm text-nyx-muted">You can invite them again from the project&apos;s Members button.</p>
                        <Button className="self-start" onClick={() => router.push(`/project/${failed.projectId}`)}>
                            Go to the assignment
                        </Button>
                    </div>
                ) : !actor ? (
                    // proxy.ts requires sign-in, so a null actor only means Clerk is still loading.
                    <LoadingBlock />
                ) : (
                    <ProjectForm
                        submitLabel={people.length ? `Create and invite ${people.length}` : 'Create Assignment'}
                        onSubmit={async ({ project_name, description, due_date }) => {
                            const project = await createProject(
                                { project_name, description: description ?? undefined, due_date },
                                actor,
                            )
                            const results = await Promise.allSettled(people.map((p) => inviteByEmail(project.id, p.email)))
                            const errors = results.flatMap((r, i) =>
                                r.status === 'rejected' ? [{ name: people[i].display_name, message: errorMessage(r.reason) }] : [],
                            )
                            if (errors.length) setFailed({ projectId: project.id, errors })
                            else router.push(`/project/${project.id}`)
                        }}
                    >
                        <MemberPicker value={people} onChange={setPeople} selfId={actor.user_id} />
                    </ProjectForm>
                )}
            </section>
        </main>
    )
}
