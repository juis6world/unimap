'use client';

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helperText?: string;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  containerClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, helperText, error, leading, trailing, className, containerClassName, ...rest },
  ref,
) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const helperId = helperText || error ? `${inputId}-helper` : undefined;
  const invalid = Boolean(error);

  return (
    <div className={cn('flex flex-col gap-1', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="text-label-large font-medium text-on-surface">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl border bg-surface-container px-3 py-2 transition-[border-color] duration-150',
          invalid
            ? 'border-error focus-within:border-error'
            : 'border-outline-variant focus-within:border-primary',
        )}
      >
        {leading ? <span className="flex text-on-surface-variant">{leading}</span> : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={invalid || undefined}
          aria-describedby={helperId}
          className={cn(
            'w-full bg-transparent text-body-large text-on-surface outline-none placeholder:text-on-surface-variant/70',
            className,
          )}
          {...rest}
        />
        {trailing ? <span className="flex text-on-surface-variant">{trailing}</span> : null}
      </div>
      {helperText || error ? (
        <p
          id={helperId}
          className={cn('text-body-small', error ? 'text-error' : 'text-on-surface-variant')}
        >
          {error ?? helperText}
        </p>
      ) : null}
    </div>
  );
});
