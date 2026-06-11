'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { roomsKeys } from '@/constants/query-keys';
import { roomsService } from '@/services/api/rooms.service';

type UseRoomSearchParams = {
  q?: string;
  buildingCode?: string | null;
  category?: string[];
  limit?: number;
  /** Disable when there is nothing meaningful to search for. */
  enabled?: boolean;
};

export function useRoomSearch({
  q,
  buildingCode,
  category,
  limit = 8,
  enabled = true,
}: UseRoomSearchParams) {
  const trimmed = q?.trim() ?? '';
  const hasCriteria = trimmed.length > 0 || (category?.length ?? 0) > 0;

  return useQuery({
    queryKey: roomsKeys.search({ q: trimmed, buildingCode: buildingCode ?? '', category }),
    queryFn: () =>
      roomsService.searchRooms({
        q: trimmed || undefined,
        buildingCode: buildingCode ?? undefined,
        category,
        limit,
      }),
    enabled: enabled && Boolean(buildingCode) && hasCriteria,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
