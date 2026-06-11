import { cn } from '@/lib/cn';

type SpinnerProps = {
  className?: string;
  size?: number;
  ariaLabel?: string;
};

export function Spinner({ className, size = 24, ariaLabel = 'Loading' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={ariaLabel}
      className={cn('inline-flex text-primary', className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-full w-full animate-spin"
      >
        <circle cx="12" cy="12" r="10" className="opacity-25" />
        <path d="M22 12a10 10 0 0 1-10 10" className="opacity-75" />
      </svg>
    </span>
  );
}
