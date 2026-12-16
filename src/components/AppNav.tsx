import Link from 'next/link';
import UserNav from './UseNav';

/** Top bar for pages outside a project (home, create, edit). */
export default function AppNav() {
  return (
    <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
      <Link href="/" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink">
        <p className="font-display text-2xl uppercase leading-none">Group Project Manager</p>
        <p className="mt-1 hidden text-sm text-nyx-muted sm:block">Keep your team aligned and moving forward.</p>
      </Link>
      <UserNav />
    </nav>
  );
}
