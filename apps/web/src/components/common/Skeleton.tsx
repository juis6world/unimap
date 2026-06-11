import type { CSSProperties } from 'react';

import { cn } from '@/lib/cn';

type SkeletonProps = {
  className?: string;
  style?: CSSProperties;
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
};

const roundedStyles = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-xl',
  full: 'rounded-full',
} as const;

export function Skeleton({ className, style, rounded = 'md' }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        'inline-block animate-pulse bg-surface-container-high',
        roundedStyles[rounded],
        className,
      )}
    />
  );
}
