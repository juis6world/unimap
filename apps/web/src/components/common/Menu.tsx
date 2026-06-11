'use client';

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '@/lib/cn';

type MenuProps = {
  /** Trigger element; receives onClick wired by the menu. */
  trigger: ReactElement<{
    onClick?: (event: React.MouseEvent) => void;
    'aria-haspopup'?: boolean;
    'aria-expanded'?: boolean;
    id?: string;
  }>;
  children: ReactNode;
  /** Alignment relative to trigger. Defaults to 'end' (right-align). */
  align?: 'start' | 'end';
  className?: string;
};

export function Menu({ trigger, children, align = 'end', className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const triggerNode = isValidElement(trigger)
    ? cloneElement(trigger, {
        onClick: (event: React.MouseEvent) => {
          trigger.props.onClick?.(event);
          setOpen((v) => !v);
        },
        'aria-haspopup': true,
        'aria-expanded': open,
        id,
      })
    : trigger;

  return (
    <div ref={wrapRef} className="relative inline-block">
      {triggerNode}
      {open ? (
        <div
          role="menu"
          aria-labelledby={id}
          className={cn(
            'absolute z-50 mt-2 min-w-[14rem] rounded-2xl border border-outline-variant',
            'bg-surface-container-high p-1 text-on-surface shadow-elev-3',
            align === 'end' ? 'right-0' : 'left-0',
            className,
          )}
          onClick={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest('[data-menu-item]')) setOpen(false);
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

type MenuItemProps = {
  onClick?: () => void;
  disabled?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function MenuItem({
  onClick,
  disabled,
  leading,
  trailing,
  children,
  className,
}: MenuItemProps) {
  return (
    <button
      type="button"
      data-menu-item
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-label-large',
        'hover:bg-on-surface/8 active:bg-on-surface/12',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    >
      {leading ? (
        <span className="inline-flex text-base text-on-surface-variant">{leading}</span>
      ) : null}
      <span className="flex-1 truncate">{children}</span>
      {trailing ? <span className="inline-flex text-on-surface-variant">{trailing}</span> : null}
    </button>
  );
}

type MenuLabelProps = {
  children: ReactNode;
};

export function MenuLabel({ children }: MenuLabelProps) {
  return (
    <p className="px-3 pt-2 pb-1 text-label-small tracking-wider text-on-surface-variant uppercase">
      {children}
    </p>
  );
}

export function MenuDivider() {
  return <hr className="my-1 border-0 border-t border-outline-variant" aria-hidden="true" />;
}
