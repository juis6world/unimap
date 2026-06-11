'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';
import type { FloorSummary } from '@/types/api.types';

type FloorSwitcherProps = {
  floors: FloorSummary[];
  activeFloor: number | null;
  onSelect: (floorNumber: number) => void;
  className?: string;
};

export function FloorSwitcher({ floors, activeFloor, onSelect, className }: FloorSwitcherProps) {
  const t = useTranslations('map.floor');

  if (floors.length === 0) {
    return (
      <div
        aria-label={t('switcher')}
        className={cn(
          'inline-flex items-center rounded-2xl border border-outline-variant bg-surface-container-high px-3 py-2 text-on-surface-variant shadow-elev-2',
          className,
        )}
      >
        <span className="text-label-large">{t('noFloors')}</span>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('switcher')}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-2xl border border-outline-variant bg-surface-container-high p-1 shadow-elev-2',
        className,
      )}
    >
      {floors.map((floor) => {
        const isActive = floor.number === activeFloor;
        return (
          <button
            key={floor.id}
            type="button"
            onClick={() => onSelect(floor.number)}
            aria-pressed={isActive}
            aria-label={t('label', { number: floor.number })}
            className={cn(
              'inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2',
              'text-label-large transition-colors',
              isActive ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-on-surface/8',
            )}
          >
            {floor.number}
          </button>
        );
      })}
    </div>
  );
}
