'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { MdHistory, MdRoute, MdSearch } from 'react-icons/md';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Spinner } from '@/components/common/Spinner';
import { describeCategory } from '@/constants/categories.icons';
import { usePathHistory } from '@/hooks/history/usePathHistory';
import { useRoomSearchHistory } from '@/hooks/history/useRoomSearchHistory';
import { useFindPath } from '@/hooks/wayfinding/useFindPath';
import { roomsService } from '@/services/api/rooms.service';
import { cn } from '@/lib/cn';
import { localizeRoomLabel } from '@/lib/room-l10n';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';

type Tab = 'searches' | 'paths';

export function HistoryPanel() {
  const t = useTranslations('map.tools');
  const tErr = useTranslations('auth.errors');
  const locale = useLocale();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);

  const buildingCode = useMapStore((s) => s.buildingCode);
  const setFloorNumber = useMapStore((s) => s.setFloorNumber);
  const setRoute = useMapStore((s) => s.setRoute);
  const focusRoom = useMapStore((s) => s.focusRoom);

  const [tab, setTab] = useState<Tab>('searches');
  const searchHistory = useRoomSearchHistory(isAuthenticated);
  const pathHistory = usePathHistory(isAuthenticated);
  const findPath = useFindPath();

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <MdHistory className="text-4xl text-on-surface-variant" aria-hidden="true" />
        <p className="text-body-medium text-on-surface-variant">{t('signInToSeeHistory')}</p>
        <Button variant="tonal" onClick={() => openAuthDialog('signIn')}>
          {t('signIn')}
        </Button>
      </div>
    );
  }

  // Replaying a history entry must NOT re-record it (search recording happens
  // only on explicit confirmation in the search field; findPath gets record:false).
  const rerunSearch = async (query: string | null) => {
    if (!query || !buildingCode) return;
    try {
      const res = await roomsService.searchRooms({ q: query, buildingCode, limit: 1 });
      const first = res.items[0];
      if (first) {
        focusRoom(first.codeId, first.floorNumber, describeCategory(first.category ?? '').color);
      } else {
        toast.info(t('noResults'));
      }
    } catch {
      toast.error(tErr('generic'));
    }
  };

  const rerunPath = (from: string, to: string) => {
    if (!buildingCode) return;
    findPath.mutate(
      { buildingCode, from, to, record: false },
      {
        onSuccess: (result) => {
          setRoute(result);
          if (result.floorsTraversed.length > 0) setFloorNumber(result.floorsTraversed[0]);
        },
        onError: () => toast.error(tErr('generic')),
      },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="inline-flex self-start rounded-full bg-surface-container p-1">
        {(['searches', 'paths'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'h-8 rounded-full px-3 text-label-large transition-colors',
              tab === key
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t(key === 'searches' ? 'historySearches' : 'historyPaths')}
          </button>
        ))}
      </div>

      {tab === 'searches' ? (
        <HistoryList
          isLoading={searchHistory.isLoading}
          isEmpty={(searchHistory.data?.length ?? 0) === 0}
          emptyLabel={t('historyEmpty')}
        >
          {searchHistory.data?.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => rerunSearch(item.query)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-on-surface/8"
              >
                <MdSearch className="text-lg text-on-surface-variant" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-body-medium text-on-surface">
                  {localizeRoomLabel(item.query, locale) ?? t('historySearches')}
                </span>
              </button>
            </li>
          ))}
        </HistoryList>
      ) : (
        <HistoryList
          isLoading={pathHistory.isLoading}
          isEmpty={(pathHistory.data?.length ?? 0) === 0}
          emptyLabel={t('historyEmpty')}
        >
          {pathHistory.data?.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => rerunPath(item.fromRoomCode, item.toRoomCode)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-on-surface/8"
              >
                <MdRoute className="text-lg text-on-surface-variant" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-body-medium text-on-surface">
                  {(localizeRoomLabel(item.fromLabel, locale) ?? item.fromRoomCode) +
                    ' → ' +
                    (localizeRoomLabel(item.toLabel, locale) ?? item.toRoomCode)}
                </span>
              </button>
            </li>
          ))}
        </HistoryList>
      )}
    </div>
  );
}

function HistoryList({
  isLoading,
  isEmpty,
  emptyLabel,
  children,
}: {
  isLoading: boolean;
  isEmpty: boolean;
  emptyLabel: string;
  children: React.ReactNode;
}) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner size={24} />
      </div>
    );
  }
  if (isEmpty) {
    return <EmptyState title={emptyLabel} />;
  }
  return <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">{children}</ul>;
}
