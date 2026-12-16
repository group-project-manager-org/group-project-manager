import { cx } from '@/components/ui';

export interface ConstellationMeterProps {
  /** 0–100 */
  progress: number;
  done?: number;
  total?: number;
  /** Number of segments in the bar. */
  stars?: number;
  className?: string;
}

/** Segmented progress bar, filled in black for the share of tasks done. */
export default function ConstellationMeter({ progress, done, total, stars = 10, className }: ConstellationMeterProps) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const filled = Math.round((pct / 100) * stars);
  const label =
    total !== undefined && done !== undefined
      ? `${pct}% done, ${done} of ${total} task${total === 1 ? '' : 's'}`
      : `${pct}% done`;

  return (
    <div className={cx('flex items-center gap-2', className)} role="img" aria-label={label} title={label}>
      <div className="flex gap-0.5" aria-hidden>
        {Array.from({ length: stars }, (_, i) => (
          <span
            key={i}
            className={cx('h-2 w-2.5 rounded-full transition-colors', i < filled ? 'bg-nyx-ink' : 'bg-nyx-tone-2')}
          />
        ))}
      </div>
      <span aria-hidden className="font-geist-mono text-xs tabular-nums text-nyx-text">
        {pct}%
      </span>
    </div>
  );
}
