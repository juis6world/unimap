'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  loading?: boolean;
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-label-large',
  md: 'h-10 px-6 text-label-large',
  lg: 'h-12 px-7 text-label-large',
};

const variantStyles: Record<ButtonVariant, string> = {
  filled:
    'bg-primary text-on-primary hover:brightness-110 active:brightness-95 disabled:bg-on-surface/12 disabled:text-on-surface/38',
  tonal:
    'bg-secondary-container text-on-secondary-container hover:brightness-105 active:brightness-95 disabled:bg-on-surface/12 disabled:text-on-surface/38',
  outlined:
    'border border-outline text-primary bg-transparent hover:bg-primary/8 active:bg-primary/12 disabled:border-on-surface/12 disabled:text-on-surface/38',
  text: 'text-primary bg-transparent hover:bg-primary/8 active:bg-primary/12 disabled:text-on-surface/38',
  elevated:
    'bg-surface-container-low text-primary shadow-elev-1 hover:shadow-elev-2 active:shadow-elev-1 disabled:bg-on-surface/12 disabled:text-on-surface/38',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'filled',
    size = 'md',
    fullWidth,
    leading,
    trailing,
    loading,
    disabled,
    children,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 rounded-full font-medium select-none',
        'transition-[background-color,box-shadow,filter] duration-150 ease-out',
        sizeStyles[size],
        variantStyles[variant],
        fullWidth && 'w-full',
        'disabled:cursor-not-allowed',
        className,
      )}
      {...rest}
    >
      {leading ? <span aria-hidden="true">{leading}</span> : null}
      <span className={cn('inline-flex items-center', loading && 'opacity-0')}>{children}</span>
      {trailing ? <span aria-hidden="true">{trailing}</span> : null}
      {loading ? (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <svg
            className="h-4 w-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" className="opacity-25" />
            <path d="M22 12a10 10 0 0 1-10 10" className="opacity-75" />
          </svg>
        </span>
      ) : null}
    </button>
  );
});
