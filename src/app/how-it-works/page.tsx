'use client'

import Link from 'next/link'
import { RiArrowLeftLine } from 'react-icons/ri'
import AppNav from '@/components/AppNav'
import { FEATURE_AI_SUMMARY } from '@/hooks/flags'

interface Section {
    id: string
    title: string
    intro?: string
    steps: string[]
    note?: string
}

const SECTIONS: Section[] = [
    {
        id: 'getting-started',
        title: 'Getting started',
        intro: 'Everything lives behind your account, so sign in first.',
        steps: [
            'Click Sign up in the top right, or Sign in if you already have an account.',
            'After signing in you land on the home page: every group assignment you belong to, plus any invitations waiting for you.',
            'Your profile picture in the top right opens your account settings and Sign out.',
        ],
    },
    {
        id: 'home',
        title: 'The home page',
        steps: [
            'Each row is a group assignment, with its due date and how many tasks are done.',
            'Assignments whose due date has passed move to a Past due list below the rest.',
            'Click a row to open the assignment.',
            "Use a row's ⋮ menu to Edit it (owner and admins) or Delete it (owner only). Deleting removes every task, note, poll and file in it, and asks you to confirm first.",
            'Invitations you have not answered yet appear at the top, with Accept and Decline.',
        ],
    },
    {
        id: 'create',
        title: 'Creating a group assignment',
        steps: [
            'On the home page, click Add New Group Assignment.',
            'Enter a name, an optional description and the due date.',
            'Search for your group members by name or email and add them. Each one gets an invitation to accept or decline.',
            'Click create. You become the owner of the assignment.',
            'Changed your mind? "← All projects" at the top takes you back without saving.',
        ],
    },
    {
        id: 'invitations',
        title: 'Invitations',
        steps: [
            'When someone invites you, you get a notification and the invitation shows at the top of your home page.',
            'Accept to join the assignment straight away. Decline to turn it down. Either way, the person who invited you is notified.',
            'The owner can invite more people later from Members, and can cancel an invitation that has not been answered yet.',
        ],
    },
    {
        id: 'members',
        title: 'Members and roles',
        intro: 'Open an assignment and click Members in its header.',
        steps: [
            'Owner: the person who created it. Edits the details, invites and removes people, makes people admins, and can delete anything.',
            "Admin: edits the assignment's details and can delete anyone's tasks, notes, polls, files, folders and comments.",
            'Member: adds and edits their own things, and moves tasks along.',
            'The owner can click Make admin or Remove admin next to a member. That person gets a notification.',
            'The owner can remove anyone except themselves. Anyone except the owner can click Leave project to leave.',
        ],
        note: "Nobody can edit what someone else wrote, not even the owner or an admin. They can only delete it.",
    },
    {
        id: 'edit',
        title: 'Editing the assignment',
        steps: [
            'Owners and admins see an Edit button in the assignment header, and Edit in its ⋮ menu on the home page.',
            'Change the name, description or due date, then save.',
            '"← All projects" at the top takes you back without saving.',
        ],
    },
    {
        id: 'tasks',
        title: 'Tasks',
        intro: 'Each task is a sheet of notebook paper. The tab is split into Not started, Working on it, Will review and Done.',
        steps: [
            'Click Add task. Give it a title, and optionally a description, priority, due date and who it is assigned to. Tap as many people as you like.',
            'The due date has to fall between the day the assignment was created and its due date.',
            'Everyone you assign the task to gets a notification.',
            'Use Show to see all tasks, only yours, or one status, and Sort to order by due date, priority or newest.',
            'Click the status (e.g. "Status: Not started ▾") to move a task along. Anyone in the group can do this.',
            "Only the task's creator can edit it, from its ⋮ menu. The creator, the owner and admins can delete it.",
            'Subtasks: click + Add subtask, write it on the line and press Enter or add. Anyone can tick them off. The bar shows how many are done. The task\'s creator can rename a subtask with its pencil icon.',
            "Comments: click 💬 to read and write comments. The task's creator and everyone it is assigned to are notified. You can delete your own comments; the owner and admins can delete anyone's.",
        ],
    },
    {
        id: 'announcements',
        title: 'Announcements',
        intro: 'Like a class noticeboard: updates the whole group can read.',
        steps: [
            'Click New announcement. Write a title and a message.',
            'Under Send to, keep Everyone or pick specific people. Only they are notified, but everyone in the group can still read it.',
            'Announcements meant for you are marked "For you".',
            'Click Reply under an announcement to answer it. The author and everyone who already replied get a notification.',
            'Turn on device notifications at the top of the tab to get a phone or desktop notification when an announcement is for you. On iPhone, add the site to your Home Screen first (Share, then Add to Home Screen) and open it from there.',
            "Announcements can't be edited once posted. The author, the owner and admins can delete one.",
        ],
    },
    {
        id: 'notes',
        title: 'Notes',
        steps: [
            'Click Add note, write up to 1000 characters and pick a colour: yellow, pink, green or blue.',
            'Pin a note to keep it at the top. Anyone can pin or unpin.',
            'Only the author can edit a note. The author, the owner and admins can delete it.',
        ],
    },
    {
        id: 'polls',
        title: 'Polls',
        steps: [
            'Click New poll. Write a question and 2 to 6 options.',
            "Choose whether votes are anonymous. Anonymous polls only show totals; otherwise everyone can see who voted for what. This can't be changed after the poll is created.",
            'Tap an option to vote. Tap a different one to change your vote. You get one vote per poll.',
            "Only the poll's author can edit it, from its ⋮ menu. Removing an option also removes its votes.",
            'The author, the owner and admins can delete a poll.',
        ],
    },
    {
        id: 'files',
        title: 'Files and folders',
        steps: [
            'Drag files onto the upload box, or click Browse files. Each file can be up to 25 MB.',
            'Click New folder to make a folder, then click it to open it. Files uploaded while a folder is open go into it.',
            'Use the icons on a file to download it, move it to another folder, or delete it.',
            'Anyone can move files. The uploader, the owner and admins can delete a file.',
            'Only the folder\'s creator can rename it. Its creator, the owner and admins can delete it, but only once it is empty.',
        ],
    },
    ...(FEATURE_AI_SUMMARY
        ? [
              {
                  id: 'ai-summary',
                  title: 'AI summary',
                  steps: [
                      'Open the AI Summary tab and generate a summary.',
                      'It describes what each member has done in the app: tasks, comments, notes and votes.',
                      'It only sees activity inside this app, so it can miss work done elsewhere. Treat it as a starting point, not a verdict.',
                  ],
              },
          ]
        : []),
    {
        id: 'notifications',
        title: 'Notifications',
        intro: 'The bell in the top right shows how many notifications you have not read.',
        steps: [
            'You are notified when you are invited, when someone answers your invitation, when a task is assigned to you, when someone comments on your task, when an announcement is for you, when someone replies to an announcement you posted or replied to, and when you are made an admin or stop being one.',
            'Every day you also get reminders for open tasks that are due today, due tomorrow or overdue, and for assignments due within 2 days.',
            'Click a notification to go straight to the assignment or task. Invitations take you to your home page.',
            'Click Mark all read to clear the count.',
        ],
    },
]

const PERMISSIONS: [string, string, string, string][] = [
    ['Edit the assignment details', 'Yes', 'Yes', 'No'],
    ['Delete the assignment', 'Yes', 'No', 'No'],
    ['Invite, remove, make admins', 'Yes', 'No', 'No'],
    ['Add tasks, announcements, notes, polls, files', 'Yes', 'Yes', 'Yes'],
    ['Edit your own things', 'Yes', 'Yes', 'Yes'],
    ["Edit someone else's things", 'No', 'No', 'No'],
    ["Delete someone else's things", 'Yes', 'Yes', 'No'],
    ['Change a task status, tick subtasks, move files', 'Yes', 'Yes', 'Yes'],
    ['Leave the assignment', 'No', 'Yes', 'Yes'],
]

export default function HowItWorksPage() {
    return (
        <main className="min-h-screen text-nyx-text">
            <AppNav />
            <div className="mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-lg text-sm text-nyx-muted transition-colors hover:text-nyx-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
                >
                    <RiArrowLeftLine aria-hidden />
                    All projects
                </Link>

                <h1 className="mt-6 font-display text-5xl uppercase leading-none sm:text-6xl">How it works</h1>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-nyx-muted">
                    Whatcha due in? keeps a group assignment in one place: who is doing which task, shared notes, quick
                    polls and files. Here is everything you can do, step by step.
                </p>

                <nav aria-label="On this page" className="mt-8 rounded-2xl border border-nyx-border p-5">
                    <p className="text-sm font-semibold">On this page</p>
                    <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        {SECTIONS.map((s, i) => (
                            <li key={s.id}>
                                <a href={`#${s.id}`} className="text-nyx-muted hover:text-nyx-ink hover:underline">
                                    {i + 1}. {s.title}
                                </a>
                            </li>
                        ))}
                        <li>
                            <a href="#permissions" className="text-nyx-muted hover:text-nyx-ink hover:underline">
                                {SECTIONS.length + 1}. Who can do what
                            </a>
                        </li>
                    </ol>
                </nav>

                {SECTIONS.map((s, i) => (
                    <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-6 pt-12">
                        <h2
                            id={`${s.id}-title`}
                            className="flex items-baseline gap-3 border-b border-nyx-border pb-2 font-display text-3xl uppercase leading-none"
                        >
                            <span className="text-nyx-muted">{String(i + 1).padStart(2, '0')}</span>
                            {s.title}
                        </h2>
                        {s.intro && <p className="mt-4 text-[15px] leading-relaxed">{s.intro}</p>}
                        <ol className="mt-4 flex flex-col gap-3">
                            {s.steps.map((step, n) => (
                                <li key={n} className="flex gap-3 text-[15px] leading-relaxed">
                                    <span
                                        aria-hidden
                                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nyx-ink text-xs font-semibold text-white"
                                    >
                                        {n + 1}
                                    </span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                        {s.note && (
                            <p className="mt-4 rounded-xl bg-nyx-card-alt px-4 py-3 text-sm leading-relaxed">{s.note}</p>
                        )}
                    </section>
                ))}

                <section id="permissions" aria-labelledby="permissions-title" className="scroll-mt-6 pt-12">
                    <h2
                        id="permissions-title"
                        className="flex items-baseline gap-3 border-b border-nyx-border pb-2 font-display text-3xl uppercase leading-none"
                    >
                        <span className="text-nyx-muted">{String(SECTIONS.length + 1).padStart(2, '0')}</span>
                        Who can do what
                    </h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[28rem] text-left text-sm">
                            <thead>
                                <tr className="border-b border-nyx-border">
                                    <th scope="col" className="py-2 pr-4 font-semibold">
                                        Action
                                    </th>
                                    <th scope="col" className="py-2 pr-4 font-semibold">
                                        Owner
                                    </th>
                                    <th scope="col" className="py-2 pr-4 font-semibold">
                                        Admin
                                    </th>
                                    <th scope="col" className="py-2 font-semibold">
                                        Member
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {PERMISSIONS.map(([action, ...cells]) => (
                                    <tr key={action} className="border-b border-nyx-border/60">
                                        <th scope="row" className="py-2 pr-4 font-normal">
                                            {action}
                                        </th>
                                        {cells.map((c, i) => (
                                            <td key={i} className={c === 'Yes' ? 'py-2 pr-4 font-semibold' : 'py-2 pr-4 text-nyx-muted'}>
                                                {c}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </main>
    )
}
