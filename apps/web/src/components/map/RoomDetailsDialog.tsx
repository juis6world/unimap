'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { MdAccessible, MdBookmark, MdBookmarkBorder, MdDirections } from 'react-icons/md';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Spinner } from '@/components/common/Spinner';
import { describeCategory } from '@/constants/categories.icons';
import { useRoomDetails } from '@/hooks/rooms/useRoomDetails';
import { useDeleteSavedRoom, useSaveRoom, useSavedRooms } from '@/hooks/saved/useSaved';
import { localizeKeyword, localizeRoomLabel } from '@/lib/room-l10n';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';

export function RoomDetailsDialog() {
  const t = useTranslations('map.room');
  const tLabels = useTranslations('map.categories.labels');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  const { isOpen, buildingCode, codeId } = useUiStore((s) => s.roomDialog);
  const close = useUiStore((s) => s.closeRoomDialog);
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);
  const startNavigationTo = useMapStore((s) => s.startNavigationTo);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isRegistered = useAuthStore((s) => s.isRegistered);

  const { data, isLoading, isError } = useRoomDetails(
    isOpen ? buildingCode : null,
    isOpen ? codeId : null,
  );

  const savedRooms = useSavedRooms(isRegistered && isOpen);
  const saveRoom = useSaveRoom();
  const deleteSavedRoom = useDeleteSavedRoom();

  const savedEntry = useMemo(
    () => savedRooms.data?.find((r) => r.buildingCode === buildingCode && r.codeId === codeId),
    [savedRooms.data, buildingCode, codeId],
  );

  const handleToggleSave = () => {
    if (!isRegistered) {
      openAuthDialog(isAuthenticated ? 'register' : 'signIn');
      return;
    }
    if (!data) return;
    if (savedEntry) {
      deleteSavedRoom.mutate(savedEntry.id, {
        onError: () => toast.error(t('loadFailed')),
      });
    } else {
      saveRoom.mutate(
        {
          buildingCode: data.buildingCode,
          codeId: data.codeId,
          floorNumber: data.floorNumber,
          label: data.label,
          category: data.category,
        },
        {
          onSuccess: () => toast.success(t('roomSaved')),
          onError: () => toast.error(t('loadFailed')),
        },
      );
    }
  };

  const { icon: CategoryIcon, labelKey, color } = describeCategory(data?.category ?? '');

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      size="sm"
      closeLabel={tCommon('close')}
      title={localizeRoomLabel(data?.label, locale) ?? t('title')}
    >
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Spinner size={28} />
        </div>
      ) : isError || !data ? (
        <p className="py-4 text-body-medium text-on-surface-variant">{t('loadFailed')}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {data.category ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-large"
                style={{ backgroundColor: `rgb(${color} / 0.16)`, color: `rgb(${color})` }}
              >
                <CategoryIcon aria-hidden="true" />
                {tLabels(labelKey)}
              </span>
            ) : null}
            <span className="inline-flex items-center rounded-full bg-surface-container px-3 py-1 text-label-large text-on-surface-variant">
              {t('floor', { floor: data.floorNumber })}
            </span>
            {data.accessible ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 text-label-large text-on-surface-variant">
                <MdAccessible aria-hidden="true" />
                {t('accessible')}
              </span>
            ) : null}
          </div>

          {data.keywords.length > 0 ? (
            <div>
              <p className="mb-1 text-label-medium text-on-surface-variant">{t('keywords')}</p>
              <div className="flex flex-wrap gap-1.5">
                {data.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full bg-surface-container px-2.5 py-0.5 text-body-small text-on-surface-variant"
                  >
                    {localizeKeyword(kw, locale)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button
              variant="filled"
              fullWidth
              leading={<MdDirections />}
              onClick={() => {
                startNavigationTo(data.codeId);
                close();
              }}
            >
              {t('navigateHere')}
            </Button>
            <Button
              variant="tonal"
              fullWidth
              leading={savedEntry ? <MdBookmark /> : <MdBookmarkBorder />}
              loading={saveRoom.isPending || deleteSavedRoom.isPending}
              onClick={handleToggleSave}
            >
              {savedEntry ? t('removeFromSaved') : t('addToSaved')}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
