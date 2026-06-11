'use client';

import { useTranslations } from 'next-intl';

import { Skeleton } from '@/components/common/Skeleton';
import { describeCategory } from '@/constants/categories.icons';
import { useRoomCategories } from '@/hooks/rooms/useRoomCategories';
import { cn } from '@/lib/cn';
import { useMapStore } from '@/store/map.store';
import type { GraphRoom } from '@/types/api.types';

type CategoryChipsRowProps = {
  /** Rooms of the current floor, used to compute which rooms to highlight. */
  rooms: GraphRoom[];
  className?: string;
};

export function CategoryChipsRow({ rooms, className }: CategoryChipsRowProps) {
  const tLabels = useTranslations('map.categories.labels');

  const { data, isLoading, isError } = useRoomCategories();
  const selected = useMapStore((s) => s.selectedCategories);
  const toggle = useMapStore((s) => s.toggleCategory);
  const setHighlightedRoomCodes = useMapStore((s) => s.setHighlightedRoomCodes);

  const handleToggle = (category: string) => {
    const next = selected.includes(category)
      ? selected.filter((c) => c !== category)
      : [...selected, category];
    toggle(category);
    const set = new Set(next);
    const matches: string[] = [];
    const colors: Record<string, string> = {};
    rooms.forEach((room) => {
      if (room.category != null && set.has(room.category)) {
        matches.push(room.id);
        colors[room.id] = describeCategory(room.category).color;
      }
    });
    setHighlightedRoomCodes(matches, colors);
  };

  if (isLoading) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} rounded="full" className="h-8 w-24" />
        ))}
      </div>
    );
  }

  if (isError || !data || data.length === 0) {
    return null;
  }

  return (
    <div
      role="toolbar"
      aria-label="Filter rooms by category"
      className={cn('flex items-center gap-2', className)}
    >
      {data.map((category) => {
        const { icon: Icon, labelKey, color } = describeCategory(category);
        const isSelected = selected.includes(category);
        return (
          <button
            key={category}
            type="button"
            aria-pressed={isSelected}
            onClick={() => handleToggle(category)}
            style={
              isSelected
                ? {
                    backgroundColor: `rgb(${color} / 0.16)`,
                    borderColor: `rgb(${color})`,
                    color: `rgb(${color})`,
                  }
                : undefined
            }
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3',
              'text-label-large transition-[background-color,border-color,color] duration-150 ease-out',
              isSelected
                ? ''
                : 'border-outline-variant bg-surface-container-high text-on-surface hover:bg-on-surface/8',
            )}
          >
            <span
              className="inline-flex text-base"
              style={{ color: `rgb(${color})` }}
              aria-hidden="true"
            >
              <Icon />
            </span>
            <span className="truncate">{tLabels(labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
}
