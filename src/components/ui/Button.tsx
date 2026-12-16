'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx';
import Spinner from './Spinner';

type Variant = 'primary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-nyx-ink text-white hover:bg-nyx-ink/85',
  ghost:
    'border border-nyx-border bg-transparent text-nyx-text hover:border-nyx-ink hover:text-nyx-ink',
  danger: 'bg-nyx-danger/15 text-nyx-danger border border-nyx-danger/40 hover:bg-nyx-danger/25',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3.5 text-xs rounded-full gap-1.5',
  md: 'h-10 px-5 text-sm rounded-full gap-2',
  lg: 'h-14 px-7 text-lg rounded-full gap-2',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center font-semibold font-geist-mono transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nyx-ink focus-visible:ring-offset-2 focus-visible:ring-offset-nyx-bg',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
});

export default Button;
