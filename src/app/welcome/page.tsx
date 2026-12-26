'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { RiArrowRightLine } from 'react-icons/ri'
import AppNav from '@/components/AppNav'

const FEATURES: { title: string; text: string }[] = [
    { title: 'Tasks', text: 'Split the work, set due dates and see who is on what.' },
    { title: 'Notes', text: 'Sticky notes for links, ideas and reminders.' },
    { title: 'Polls', text: 'Settle "when do we meet?" in one tap.' },
    { title: 'Files', text: 'One place for drafts, slides and the brief.' },
]

/** Public landing page for signed-out visitors; the proxy sends them here instead of a 404. */
export default function WelcomePage() {
    // Same paper background as the home page.
    useEffect(() => {
        document.documentElement.classList.add('paper')
        return () => document.documentElement.classList.remove('paper')
    }, [])

    return (
        <main className="min-h-screen text-nyx-text">
            <AppNav />

            <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:pt-10">
                <section className="flex flex-col items-start gap-6">
                    <h1 className="text-balance font-display text-[clamp(3rem,13vw,6.5rem)] uppercase leading-[0.95] lg:text-[clamp(5rem,8.5vw,8rem)]">
                        Plan projects, assign work.
                    </h1>
                    <p className="max-w-xl text-lg leading-relaxed text-nyx-muted">
                        Whatcha due in? keeps your uni group assignment in one place, so everyone knows what to do and who did
                        what.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href="/sign-up"
                            className="inline-flex h-12 items-center rounded-full bg-nyx-ink px-7 text-base font-semibold text-white transition-colors hover:bg-nyx-ink/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-2"
                        >
                            Sign up
                        </Link>
                        <Link
                            href="/sign-in"
                            className="inline-flex h-12 items-center rounded-full border border-nyx-ink/30 bg-white/60 px-7 text-base font-semibold text-nyx-ink backdrop-blur transition-colors hover:border-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                        >
                            Sign in
                        </Link>
                    </div>
                    <Link
                        href="/how-it-works"
                        className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-nyx-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                    >
                        See how it works
                        <RiArrowRightLine aria-hidden />
                    </Link>
                </section>

                <ul className="grid content-start gap-3 sm:grid-cols-2 lg:pt-4">
                    {FEATURES.map((f) => (
                        <li
                            key={f.title}
                            className="rounded-2xl border border-white/60 bg-white/55 p-5 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.35)] backdrop-blur-md"
                        >
                            <h2 className="font-display text-2xl uppercase leading-none">{f.title}</h2>
                            <p className="mt-2 text-[15px] leading-relaxed text-nyx-muted">{f.text}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    )
}
