'use client';

import { useQuery } from '@tanstack/react-query';

import { roomsKeys } from '@/constants/query-keys';
import { roomsService } from '@/services/api/rooms.service';

export function useRoomDetails(
  buildingCode: string | undefined | null,
  codeId: string | undefined | null,
) {
  return useQuery({
    queryKey: roomsKeys.details(buildingCode ?? '', codeId ?? ''),
    queryFn: () => roomsService.getRoomDetails(buildingCode as string, codeId as string),
    enabled: Boolean(buildingCode) && Boolean(codeId),
    staleTime: 60_000,
  });
}
