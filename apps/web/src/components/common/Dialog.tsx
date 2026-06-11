'use client';

import { MdClose } from 'react-icons/md';
import { useEffect, useRef, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** When set, dialog renders without title bar. */
  hideHeader?: boolean;
  /** Max width preset; defaults to 'md'. */
  size?: 'sm' | 'md' | 'lg';
  closeLabel?: string;
};

const sizeStyles = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
} as const;

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  hideHeader,
  size = 'md',
  closeLabel = 'Close',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousActive = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      } else if (event.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusable = Array.from(
          panel.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);

    // Focus first focusable element in panel
    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      const first = panel?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input:not([type="hidden"]), select, [tabindex]:not([tabindex="-1"])',
      );
      first?.focus();
    }, 0);

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      previousActive?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : undefined}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center sm:p-6"
    >
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        className={cn(
          'relative w-full overflow-hidden rounded-3xl bg-surface-container-high text-on-surface shadow-elev-3',
          sizeStyles[size],
        )}
      >
        {!hideHeader && (title || description) ? (
          <header className="flex items-start gap-3 px-6 pt-6">
            <div className="flex-1">
              {title ? <h2 className="text-headline-small font-medium">{title}</h2> : null}
              {description ? (
                <p className="mt-1 text-body-medium text-on-surface-variant">{description}</p>
              ) : null}
            </div>
            <IconButton
              icon={<MdClose />}
              label={closeLabel}
              onClick={onClose}
              size="sm"
              className="-mt-2 -mr-2"
            />
          </header>
        ) : null}
        <div className={cn(!hideHeader && (title || description) ? 'p-6 pt-4' : 'p-6')}>
          {children}
        </div>
      </div>
    </div>
  );
}
