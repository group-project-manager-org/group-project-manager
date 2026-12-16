'use client';

import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

export interface AddButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
}

/** The tab's main action: black pill with a plus. */
export default function AddButton({ label = 'Add', className, type = 'button', ...rest }: AddButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex h-10 items-center gap-2 rounded-full bg-nyx-ink px-5',
        'text-sm font-semibold text-white transition-colors whitespace-nowrap',
        'hover:bg-nyx-ink/85',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      <span aria-hidden>+</span>
      {label}
    </button>
  );
}
