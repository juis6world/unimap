'use client';

import { useTranslations } from 'next-intl';
import { MdApartment, MdCheck, MdExpandMore } from 'react-icons/md';

import { Menu, MenuItem, MenuLabel } from '@/components/common/Menu';
import { useBuildings } from '@/hooks/maps/useBuildings';
import { cn } from '@/lib/cn';
import { useMapStore } from '@/store/map.store';

type BuildingPickerProps = {
  className?: string;
};

export function BuildingPicker({ className }: BuildingPickerProps) {
  const t = useTranslations('map.building');
  const { data: buildings } = useBuildings();
  const buildingCode = useMapStore((s) => s.buildingCode);
  const setBuildingCode = useMapStore((s) => s.setBuildingCode);
  const setFloorNumber = useMapStore((s) => s.setFloorNumber);
  const clearHighlights = useMapStore((s) => s.clearHighlights);
  const clearRoute = useMapStore((s) => s.clearRoute);

  const current = buildings?.find((b) => b.code === buildingCode) ?? null;

  // With a single building there is nothing to switch between.
  if (!buildings || buildings.length <= 1) return null;

  const select = (code: string) => {
    if (code === buildingCode) return;
    setBuildingCode(code);
    setFloorNumber(null);
    clearHighlights();
    clearRoute();
  };

  return (
    <Menu
      align="start"
      trigger={
        <button
          type="button"
          aria-label={t('switch')}
          className={cn(
            'flex h-12 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-high px-3 text-on-surface shadow-elev-2 transition-colors hover:bg-surface-container',
            className,
          )}
        >
          <span className="inline-flex text-xl text-on-surface-variant" aria-hidden="true">
            <MdApartment />
          </span>
          <span className="hidden max-w-[8rem] truncate text-label-large md:inline">
            {current?.name ?? t('switch')}
          </span>
          <MdExpandMore className="text-on-surface-variant" aria-hidden="true" />
        </button>
      }
    >
      <MenuLabel>{t('switch')}</MenuLabel>
      {buildings.map((building) => (
        <MenuItem
          key={building.code}
          leading={<MdApartment />}
          trailing={building.code === buildingCode ? <MdCheck /> : null}
          onClick={() => select(building.code)}
        >
          {building.name}
        </MenuItem>
      ))}
    </Menu>
  );
}
