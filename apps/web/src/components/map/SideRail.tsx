'use client';

import { useTranslations } from 'next-intl';
import { MdBookmark, MdEvent, MdHistory, MdNavigation } from 'react-icons/md';
import type { ComponentType, SVGProps } from 'react';

import { cn } from '@/lib/cn';
import { useMapStore, type MapTool } from '@/store/map.store';

type SideRailItem = {
  key: MapTool;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

const TOOLS: SideRailItem[] = [
  { key: 'navigation', icon: MdNavigation },
  { key: 'saved', icon: MdBookmark },
  { key: 'events', icon: MdEvent },
  { key: 'history', icon: MdHistory },
];

type SideRailProps = {
  className?: string;
};

export function SideRail({ className }: SideRailProps) {
  const t = useTranslations('map.sideRail');
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);

  return (
    <nav
      aria-label="Map tools"
      className={cn(
        'flex rounded-2xl border border-outline-variant bg-surface-container-high p-1 shadow-elev-2',
        'flex-row sm:flex-col',
        className,
      )}
    >
      {TOOLS.map(({ key, icon: Icon }) => {
        const isActive = activeTool === key;
        return (
          <button
            key={key}
            type="button"
            aria-label={t(key)}
            aria-pressed={isActive}
            onClick={() => setActiveTool(key)}
            className={cn(
              'inline-flex w-16 flex-col items-center justify-center gap-1 rounded-xl p-2 transition-colors',
              isActive
                ? 'bg-primary/12 text-primary'
                : 'text-on-surface-variant hover:bg-on-surface/8',
            )}
          >
            <Icon className="text-xl" aria-hidden="true" />
            <span className="text-label-small">{t(key)}</span>
          </button>
        );
      })}
    </nav>
  );
}
