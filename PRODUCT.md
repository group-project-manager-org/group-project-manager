# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
University students running a group assignment together, usually a small group of 3 to 6. Each student may be in several groups at once, one per course. Their job is to split the work, keep track of it to the due date, and make each person's contribution visible.

## Product Purpose
A shared workspace for one group assignment. The main reason it exists is **fair contribution**: it makes clear who did what, so no one carries the group alone. It succeeds when every member can see the split of work and their own share, and when the group hands in on time without disputes over effort.

## Positioning
A shared doc or group chat shows only what the group produced. This product records who did each piece: assigned tasks, completed work and per-member summaries. That record of contribution is what it offers that a generic tool doesn't.

## Operating Context
- Students coordinate between classes and outside of them. They use it alongside group chats, shared docs and their university's learning system, and they plan around a hard due date.
- Locale: Australian English (dates shown day before month, en-AU formatting).

## Capabilities and Constraints
- Projects (one per assignment) with a name, description, due date and members. The owner invites members, and each invitation must be accepted. The inviter is notified when an invitation is accepted or declined.
- Four tabs per project: **Tasks** (status, priority, due date, assignee, subtasks, comments), **Notes**, **Polls** and **Files** (25 MB limit per file).
- Per-member contribution summary (AI-generated, behind a feature flag), project progress, notifications, due-date reminders and realtime updates.
- Stack is fixed: Next.js 16 App Router, React 18, Tailwind 3, Clerk auth, Supabase (Postgres with RLS, plus Storage).
- Open decision: the product name. "NYX" and "Group Project Manager" are both working names. Neither is final.

## Brand Commitments
None yet. The name and the visual identity are both open. The current NYX night-sky theme (constellation meter, `nyx-*` tokens) is the incumbent look, not a commitment.

## Evidence on Hand
- No testimonials, usage data, press or case studies. Don't invent any.

## Product Principles
1. Contribution is visible and fair: every piece of work traces back to a person.
2. The due date is the frame: progress and urgency are always measured against it.
3. Low friction for busy students: a member should know in seconds what's theirs to do.
4. One place for the assignment: tasks, notes, decisions and files live together.
