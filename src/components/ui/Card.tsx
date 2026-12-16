import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Use the alternate, slightly darker card background. */
  alt?: boolean;
}

export default function Card({ alt = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-nyx-border',
        alt ? 'bg-nyx-card-alt' : 'bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_24px_-14px_rgba(0,0,0,0.18)]',
        className,
      )}
      {...rest}
    />
  );
}
