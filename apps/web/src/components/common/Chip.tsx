'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { className, selected, leading, trailing, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3',
        'text-label-large transition-[background-color,border-color,filter] duration-150 ease-out',
        selected
          ? 'border-secondary-container bg-secondary-container text-on-secondary-container'
          : 'border-outline-variant bg-surface text-on-surface hover:bg-on-surface/4',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      {leading ? (
        <span className="inline-flex text-base" aria-hidden="true">
          {leading}
        </span>
      ) : null}
      <span className="truncate">{children}</span>
      {trailing ? (
        <span className="inline-flex text-base" aria-hidden="true">
          {trailing}
        </span>
      ) : null}
    </button>
  );
});
