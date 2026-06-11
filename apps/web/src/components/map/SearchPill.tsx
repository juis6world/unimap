'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { MdClose, MdSearch } from 'react-icons/md';
import { toast } from 'sonner';

import { Spinner } from '@/components/common/Spinner';
import { describeCategory } from '@/constants/categories.icons';
import { useRoomSearch } from '@/hooks/rooms/useRoomSearch';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/cn';
import { localizeRoomLabel } from '@/lib/room-l10n';
import { historyService } from '@/services/api/history.service';
import { roomsService } from '@/services/api/rooms.service';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import type { RoomSearchItem } from '@/types/api.types';

/** How many matches a confirmed search may highlight at once. */
const CONFIRM_SEARCH_LIMIT = 30;

type SearchPillProps = {
  floorNumber?: number | null;
  className?: string;
};

export function SearchPill({ floorNumber, className }: SearchPillProps) {
  const t = useTranslations('map.search');
  const tLabels = useTranslations('map.categories.labels');
  const locale = useLocale();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const buildingCode = useMapStore((s) => s.buildingCode);
  const focusRoom = useMapStore((s) => s.focusRoom);
  const focusSearchResults = useMapStore((s) => s.focusSearchResults);
  const clearHighlights = useMapStore((s) => s.clearHighlights);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [confirming, setConfirming] = useState(false);
  const debounced = useDebouncedValue(query, 250);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const { data, isFetching } = useRoomSearch({
    q: debounced,
    buildingCode,
    enabled: open,
  });
  const results = data?.items ?? [];

  useEffect(() => {
    setActiveIndex(-1);
  }, [debounced]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const placeholder =
    typeof floorNumber === 'number'
      ? t('placeholder', { floor: floorNumber })
      : t('placeholderNoFloor');

  /** Record a meaningful query in the search history (fire-and-forget). */
  const recordHistory = (meaningfulQuery: string) => {
    if (!isAuthenticated || !meaningfulQuery.trim()) return;
    void historyService
      .recordRoomSearch(meaningfulQuery.trim(), buildingCode ?? undefined)
      .catch(() => undefined);
  };

  const handleSelect = (item: RoomSearchItem) => {
    const label = localizeRoomLabel(item.label, locale) ?? item.codeId;
    // Highlight the chosen room in its category color and switch to its floor.
    focusRoom(item.codeId, item.floorNumber, describeCategory(item.category ?? '').color);
    recordHistory(item.label ?? item.codeId);
    setQuery(label);
    setOpen(false);
    setActiveIndex(-1);
  };

  /**
   * Confirmed search (Enter without a picked suggestion): highlight every
   * match in its category color — same presentation as category filters —
   * then jump to the top match's floor and zoom to it.
   */
  const confirmSearch = async () => {
    const q = query.trim();
    if (!q || !buildingCode || confirming) return;
    setConfirming(true);
    try {
      const { items } = await roomsService.searchRooms({
        q,
        buildingCode,
        limit: CONFIRM_SEARCH_LIMIT,
      });
      if (items.length === 0) {
        toast.info(t('noResults'));
        return;
      }
      const top = items[0];
      focusSearchResults(
        items.map((item) => ({
          codeId: item.codeId,
          color: describeCategory(item.category ?? '').color,
        })),
        top.floorNumber,
      );
      recordHistory(q);
      setOpen(false);
      setActiveIndex(-1);
    } catch {
      toast.error(t('failed'));
    } finally {
      setConfirming(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) {
        handleSelect(results[activeIndex]);
      } else {
        void confirmSearch();
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && debounced.trim().length > 0;

  return (
    <div ref={rootRef} className={cn('relative w-full max-w-md', className)}>
      <div
        className={cn(
          'flex h-12 w-full items-center gap-3 border border-outline-variant bg-surface-container-high px-4 shadow-elev-2 transition-colors',
          showDropdown && results.length > 0 ? 'rounded-t-3xl' : 'rounded-full',
        )}
      >
        <span className="inline-flex text-xl text-on-surface-variant" aria-hidden="true">
          {confirming ? <Spinner size={20} /> : <MdSearch />}
        </span>
        <input
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent text-body-large text-on-surface outline-none placeholder:text-on-surface-variant/70 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            aria-label={t('clear')}
            onClick={() => {
              setQuery('');
              setOpen(false);
              clearHighlights();
            }}
            className="inline-flex rounded-full p-1 text-on-surface-variant transition-colors hover:bg-on-surface/8"
          >
            <MdClose />
          </button>
        ) : null}
      </div>

      {showDropdown ? (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 max-h-80 overflow-y-auto rounded-b-3xl border border-t-0 border-outline-variant bg-surface-container-high py-2 shadow-elev-3"
        >
          {results.length === 0 ? (
            <li className="px-4 py-3 text-body-medium text-on-surface-variant">
              {isFetching ? t('searching') : t('noResults')}
            </li>
          ) : (
            results.map((item, index) => {
              const { icon: Icon, labelKey } = describeCategory(item.category ?? '');
              return (
                <li key={item.id} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(item)}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors',
                      index === activeIndex ? 'bg-on-surface/8' : 'hover:bg-on-surface/4',
                    )}
                  >
                    <span
                      className="inline-flex text-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      <Icon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-large text-on-surface">
                        {localizeRoomLabel(item.label, locale) ?? item.codeId}
                      </span>
                      <span className="block truncate text-body-small text-on-surface-variant">
                        {tLabels(labelKey)} · {t('floorShort', { floor: item.floorNumber })}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
