"use client";

import Link from "next/link";
import { RiQuestionLine } from "react-icons/ri";
import { Show, SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import NotificationBell from "./NotificationBell";

export default function UserNav() {
  const { user } = useUser();

  return (
    <div className="flex items-center gap-3">
      <Show when="signed-out">
        <SignInButton />
        <SignUpButton />
      </Show>
      <Show when="signed-in">
        <Link
          href="/how-it-works"
          aria-label="How it works"
          title="How it works"
          className="rounded-full p-2 text-nyx-text transition-colors hover:bg-nyx-menu focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink"
        >
          <RiQuestionLine size={20} aria-hidden />
        </Link>
        <NotificationBell />
        <span className="hidden text-sm font-medium text-nyx-text sm:inline">
          {user?.firstName ?? user?.fullName}
        </span>
        <UserButton />
      </Show>
    </div>
  );
}
