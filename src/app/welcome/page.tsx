'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RiArrowRightLine, RiPauseLine, RiPlayLine } from 'react-icons/ri'
import AppNav from '@/components/AppNav'

interface Feature {
    title: string
    /** Headline lines; the `bold` line is set heavier, like the one highlighted word in a poster. */
    lines: string[]
    bold: number
    text: string
    dark: boolean
}

const FEATURES: Feature[] = [
    { title: 'Tasks', lines: ['Split', 'the work', 'fairly'], bold: 2, text: 'Set due dates and see who is on what.', dark: false },
    { title: 'Notes', lines: ['Every idea', 'in one', 'place'], bold: 0, text: 'Sticky notes for links and reminders.', dark: true },
    { title: 'Polls', lines: ['Settle it', 'in one', 'tap'], bold: 2, text: '"When do we meet?" Sorted.', dark: false },
    { title: 'Files', lines: ['Drafts', 'slides', 'the brief'], bold: 1, text: 'Everything the group needs, together.', dark: true },
]

const SLIDE_MS = 4000

/** Where a card sits in the fanned deck, by how far it is behind the front card. */
const DECK = [
    'z-30 translate-x-0 rotate-0 scale-100',
    'z-20 translate-x-12 rotate-[5deg] scale-[0.94]',
    'z-10 translate-x-24 rotate-[10deg] scale-[0.88]',
    'z-0 translate-x-24 rotate-[10deg] scale-[0.82]',
]

function PosterCard({ feature, n }: { feature: Feature; n: number }) {
    const { dark } = feature
    return (
        <div
            className={`flex aspect-[4/5] w-64 flex-col p-6 text-left shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] sm:w-80 sm:p-7 ${
                dark
                    ? 'bg-[radial-gradient(120%_80%_at_80%_110%,#4f4e4b_0%,#0a0a0a_60%)] text-white'
                    : 'bg-[linear-gradient(180deg,#ffffff_0%,#ffffff_55%,#dad7d1_100%)] text-nyx-ink'
            }`}
        >
            <div className={`flex items-start justify-between text-[10px] uppercase sm:text-[11px] tracking-[0.18em] ${dark ? 'text-white/70' : 'text-nyx-muted'}`}>
                <span className={`text-sm font-bold sm:text-base ${dark ? 'text-white' : 'text-nyx-ink'}`}>{feature.title}</span>
                <span className="tabular-nums">
                    {String(n).padStart(2, '0')} / {String(FEATURES.length).padStart(2, '0')}
                </span>
            </div>

            <h2 className="mt-6 text-[1.8rem] uppercase leading-[1.05] tracking-wide sm:mt-8 sm:text-[2.25rem]">
                {feature.lines.map((line, i) => (
                    <span key={line} className={`block ${i === feature.bold ? 'font-semibold' : 'font-extralight'}`}>
                        {line}
                    </span>
                ))}
            </h2>
            <span aria-hidden className={`mt-3 block h-px w-8 ${dark ? 'bg-white/60' : 'bg-nyx-ink/60'}`} />

            <div className="mt-auto flex items-end justify-between gap-4">
                <p className={`max-w-[13rem] text-[11px] leading-snug sm:text-[13px] ${dark ? 'text-white/75' : 'text-nyx-muted'}`}>{feature.text}</p>
                <span aria-hidden className="text-lg leading-none">
                    ↘
                </span>
            </div>
        </div>
    )
}

/** Fanned deck of poster cards that cycles. Pauses on hover/focus, has a pause button, and stays still for reduced motion. */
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
    }, [paused, hovered, index])

    return (
        <section
            aria-roledescription="carousel"
            aria-label="What you can do"
            className="flex min-w-0 shrink-0 flex-col items-center gap-5"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
        >
            {/* Click the deck for the next card. The right margin makes room for the fanned cards, so the whole fan sits centred. */}
            <div className="relative aspect-[4/5] w-64 sm:w-80" style={{ marginRight: '6rem' }}>
                {FEATURES.map((f, i) => {
                    const depth = (i - index + FEATURES.length) % FEATURES.length
                    return (
                        <div
                            key={f.title}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} of ${FEATURES.length}: ${f.title}`}
                            aria-hidden={depth !== 0}
                            className={`absolute inset-0 origin-bottom-left transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${DECK[depth]}`}
                        >
                            <PosterCard feature={f} n={i + 1} />
                        </div>
                    )
                })}
                {/* Invisible button over the whole deck, so the cards stay readable text. */}
                <button
                    type="button"
                    onClick={() => setIndex((i) => (i + 1) % FEATURES.length)}
                    aria-label={`Next card: ${FEATURES[(index + 1) % FEATURES.length].title}`}
                    className="absolute -inset-y-2 -left-2 -right-24 z-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                />
            </div>

            <div className="mr-24 mt-6 flex items-center gap-3">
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

            {/* Side by side on wide screens, with the pair centred in the space under the header. */}
            <div className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-6xl flex-col items-center justify-center gap-14 px-4 pb-16 pt-6 text-center sm:px-6 lg:flex-row lg:gap-20 lg:pb-24 lg:text-left">
                <section className="flex flex-col items-center gap-6 lg:max-w-xl lg:items-start">
                    <h1 className="text-balance font-display text-[clamp(2.75rem,min(11vw,11vh),7rem)] uppercase leading-[0.95] lg:text-[clamp(3.5rem,min(6.5vw,12vh),6.5rem)]">
                        Plan projects, assign work.
                    </h1>
                    <p className="max-w-xl text-lg leading-relaxed text-nyx-muted">
                        Whatcha due in? keeps your uni group assignment in one place, so everyone knows what to do and who did
                        what.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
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
