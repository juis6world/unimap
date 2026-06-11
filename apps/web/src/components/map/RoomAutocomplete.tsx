'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { MdClose } from 'react-icons/md';

import { describeCategory } from '@/constants/categories.icons';
import { useRoomSearch } from '@/hooks/rooms/useRoomSearch';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/cn';
import { localizeRoomLabel } from '@/lib/room-l10n';
import type { RoomSearchItem } from '@/types/api.types';

type RoomAutocompleteProps = {
  buildingCode: string | null;
  value: RoomSearchItem | null;
  onChange: (room: RoomSearchItem | null) => void;
  label: string;
  placeholder?: string;
  leading?: React.ReactNode;
};

export function RoomAutocomplete({
  buildingCode,
  value,
  onChange,
  label,
  placeholder,
  leading,
}: RoomAutocompleteProps) {
  const t = useTranslations('map.search');
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounced = useDebouncedValue(query, 250);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const { data, isFetching } = useRoomSearch({ q: debounced, buildingCode, enabled: open });
  const results = data?.items ?? [];

  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const select = (room: RoomSearchItem) => {
    onChange(room);
    setQuery('');
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      select(results[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && debounced.trim().length > 0;

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1">
      <span className="text-label-large font-medium text-on-surface">{label}</span>
      {value ? (
        <div className="flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-3 py-2">
          {leading ? <span className="text-on-surface-variant">{leading}</span> : null}
          <span className="min-w-0 flex-1 truncate text-body-large text-on-surface">
            {localizeRoomLabel(value.label, locale) ?? value.codeId}
          </span>
          <button
            type="button"
            aria-label={t('clear')}
            onClick={() => onChange(null)}
            className="inline-flex rounded-full p-1 text-on-surface-variant transition-colors hover:bg-on-surface/8"
          >
            <MdClose />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 focus-within:border-primary">
          {leading ? <span className="text-on-surface-variant">{leading}</span> : null}
          <input
            type="search"
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-autocomplete="list"
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-body-large text-on-surface outline-none placeholder:text-on-surface-variant/70 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
      )}

      {showDropdown && !value ? (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-outline-variant bg-surface-container-high py-2 shadow-elev-3"
        >
          {results.length === 0 ? (
            <li className="px-4 py-3 text-body-medium text-on-surface-variant">
              {isFetching ? t('searching') : t('noResults')}
            </li>
          ) : (
            results.map((item, index) => {
              const { icon: Icon } = describeCategory(item.category ?? '');
              return (
                <li key={item.id} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(item)}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2 text-left transition-colors',
                      index === activeIndex ? 'bg-on-surface/8' : 'hover:bg-on-surface/4',
                    )}
                  >
                    <span className="text-lg text-on-surface-variant" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-medium text-on-surface">
                        {localizeRoomLabel(item.label, locale) ?? item.codeId}
                      </span>
                      <span className="block truncate text-body-small text-on-surface-variant">
                        {t('floorShort', { floor: item.floorNumber })}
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
