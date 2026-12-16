import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export type BadgeTone = 'violet' | 'gold' | 'mint' | 'coral' | 'muted';

export const TONES: Record<BadgeTone, string> = {
  // Legacy key names; black and white now: outline, grey fill, solid black, red.
  violet: 'bg-transparent text-nyx-ink border-nyx-ink',
  gold: 'bg-nyx-tone-1 text-nyx-ink border-nyx-tone-1',
  mint: 'bg-nyx-ink text-white border-nyx-ink',
  coral: 'bg-nyx-danger/10 text-nyx-danger border-nyx-danger/40',
  muted: 'bg-transparent text-nyx-muted border-nyx-border',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** Small pill. */
export default function Badge({ tone = 'muted', className, ...rest }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
        TONES[tone],
        className,
      )}
      {...rest}
    />
  );
}
