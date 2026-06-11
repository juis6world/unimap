'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type IconButtonVariant = 'standard' | 'filled' | 'tonal' | 'outlined';
export type IconButtonSize = 'sm' | 'md' | 'lg';

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: ReactNode;
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  active?: boolean;
};

const sizeStyles: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8 text-base',
  md: 'h-10 w-10 text-lg',
  lg: 'h-12 w-12 text-xl',
};

const variantStyles: Record<IconButtonVariant, string> = {
  standard: 'text-on-surface-variant hover:bg-on-surface/8 active:bg-on-surface/12',
  filled: 'bg-primary text-on-primary hover:brightness-110 active:brightness-95',
  tonal:
    'bg-secondary-container text-on-secondary-container hover:brightness-105 active:brightness-95',
  outlined: 'border border-outline text-on-surface hover:bg-on-surface/8 active:bg-on-surface/12',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, icon, label, variant = 'standard', size = 'md', active, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        'transition-[background-color,filter] duration-150 ease-out',
        sizeStyles[size],
        variantStyles[variant],
        active && 'bg-secondary-container text-on-secondary-container',
        'disabled:cursor-not-allowed disabled:text-on-surface/38',
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  );
});
