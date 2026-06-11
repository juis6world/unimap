'use client';

import { useTranslations } from 'next-intl';
import { MdClose } from 'react-icons/md';

import { IconButton } from '@/components/common/IconButton';
import { cn } from '@/lib/cn';
import { useMapStore } from '@/store/map.store';

import { EventsPanel } from './panels/EventsPanel';
import { HistoryPanel } from './panels/HistoryPanel';
import { NavigationPanel } from './panels/NavigationPanel';
import { SavedPanel } from './panels/SavedPanel';

type ToolPanelProps = {
  className?: string;
};

/**
 * Google-Maps-style expanding sheet anchored to the side rail. Renders the
 * panel for the currently active tool; collapses when no tool is selected.
 */
export function ToolPanel({ className }: ToolPanelProps) {
  const t = useTranslations('map.tools');
  const tCommon = useTranslations('common');
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);

  if (!activeTool) return null;

  const titleKey = activeTool;

  return (
    <section
      aria-label={t(titleKey)}
      className={cn(
        'pointer-events-auto flex max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-outline-variant bg-surface-container-high shadow-elev-3',
        className,
      )}
    >
      <header className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
        <h2 className="text-title-medium font-medium text-on-surface">{t(titleKey)}</h2>
        <IconButton
          icon={<MdClose />}
          label={tCommon('close')}
          size="sm"
          onClick={() => setActiveTool(activeTool)}
        />
      </header>
      <div className="overflow-y-auto p-5">
        {activeTool === 'navigation' ? <NavigationPanel /> : null}
        {activeTool === 'history' ? <HistoryPanel /> : null}
        {activeTool === 'saved' ? <SavedPanel /> : null}
        {activeTool === 'events' ? <EventsPanel /> : null}
      </div>
    </section>
  );
}
