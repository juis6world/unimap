'use client';

import { useTranslations } from 'next-intl';
import { MdAdd, MdCenterFocusStrong, MdRemove } from 'react-icons/md';

import { IconButton } from '@/components/common/IconButton';

type ZoomControlsProps = {
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** Reset the map to its initial default view (scale + position). */
  onReset: () => void;
};

export function ZoomControls({ onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
  const t = useTranslations('map.zoom');

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="inline-flex rounded-2xl border border-outline-variant bg-surface-container-high shadow-elev-2">
        <IconButton icon={<MdCenterFocusStrong />} label={t('reset')} onClick={onReset} size="md" />
      </div>
      <div
        role="group"
        aria-label={t('in') + ' / ' + t('out')}
        className="inline-flex flex-col rounded-2xl border border-outline-variant bg-surface-container-high shadow-elev-2"
      >
        <IconButton
          icon={<MdAdd />}
          label={t('in')}
          onClick={onZoomIn}
          size="md"
          className="rounded-b-none"
        />
        <hr className="border-0 border-t border-outline-variant" aria-hidden="true" />
        <IconButton
          icon={<MdRemove />}
          label={t('out')}
          onClick={onZoomOut}
          size="md"
          className="rounded-t-none"
        />
      </div>
    </div>
  );
}
