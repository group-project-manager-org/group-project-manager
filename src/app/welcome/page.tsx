'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RiArrowRightLine, RiPauseLine, RiPlayLine } from 'react-icons/ri'
import AppNav from '@/components/AppNav'

const FEATURES: { title: string; text: string }[] = [
    { title: 'Tasks', text: 'Split the work, set due dates and see who is on what.' },
    { title: 'Notes', text: 'Sticky notes for links, ideas and reminders.' },
    { title: 'Polls', text: 'Settle "when do we meet?" in one tap.' },
    { title: 'Files', text: 'One place for drafts, slides and the brief.' },
]

const SLIDE_MS = 4000

/** Auto-advancing feature cards. Pauses on hover/focus, has a pause button, and stays still for reduced motion. */
function FeatureCarousel() {
    const [index, setIndex] = useState(0)
    const [paused, setPaused] = useState(false)
    const [hovered, setHovered] = useState(false)

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true)
    }, [])

    useEffect(() => {
        if (paused || hovered) return
        const id = window.setInterval(() => setIndex((i) => (i + 1) % FEATURES.length), SLIDE_MS)
        return () => window.clearInterval(id)
    }, [paused, hovered])

    return (
        <section
            aria-roledescription="carousel"
            aria-label="What you can do"
            className="flex min-w-0 flex-col gap-4 lg:pt-4"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
        >
            {/* Slides carry their own padding, so the shadow has room and no neighbour peeks in at the edges. */}
            <div className="-mx-4 -my-6 overflow-hidden">
                <div
                    className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `translateX(-${index * 100}%)` }}
                    aria-live={paused ? 'polite' : 'off'}
                >
                    {FEATURES.map((f, i) => (
                        <div
                            key={f.title}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} of ${FEATURES.length}: ${f.title}`}
                            aria-hidden={i !== index}
                            className="w-full shrink-0 px-4 py-6"
                        >
                            <div className="liquid-glass flex min-h-[18rem] flex-col justify-between rounded-[1.75rem] p-8 sm:p-10">
                                <span className="text-sm font-semibold tabular-nums text-nyx-muted">
                                    {String(i + 1).padStart(2, '0')} / {String(FEATURES.length).padStart(2, '0')}
                                </span>
                                <div>
                                    <h2 className="font-display text-6xl uppercase leading-none sm:text-7xl">{f.title}</h2>
                                    <p className="mt-3 max-w-md text-lg leading-relaxed text-nyx-text/80">{f.text}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                    {FEATURES.map((f, i) => (
                        <button
                            key={f.title}
                            type="button"
                            onClick={() => setIndex(i)}
                            aria-label={`Show ${f.title}`}
                            aria-current={i === index}
                            className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-2 ${
                                i === index ? 'w-8 bg-nyx-ink' : 'w-2.5 bg-nyx-ink/25 hover:bg-nyx-ink/50'
                            }`}
                        />
                    ))}
                </div>
                <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
                    className="ml-1 rounded-full p-1.5 text-nyx-ink transition-colors hover:bg-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                >
                    {paused ? <RiPlayLine size={16} aria-hidden /> : <RiPauseLine size={16} aria-hidden />}
                </button>
            </div>
        </section>
    )
}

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

            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:pt-6">
                <section className="flex flex-col items-start gap-6">
                    <h1 className="text-balance font-display text-[clamp(2.75rem,min(13vw,11vh),6.5rem)] uppercase leading-[0.95] lg:text-[clamp(3.5rem,min(8.5vw,12.5vh),8rem)]">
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

                <FeatureCarousel />
            </div>
        </main>
    )
}
