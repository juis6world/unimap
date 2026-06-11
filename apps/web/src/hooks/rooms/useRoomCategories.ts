'use client';

import { useQuery } from '@tanstack/react-query';

import { roomsKeys } from '@/constants/query-keys';
import { roomsService } from '@/services/api/rooms.service';

export function useRoomCategories() {
  return useQuery({
    queryKey: roomsKeys.categories(),
    queryFn: () => roomsService.listCategories(),
    staleTime: 5 * 60_000,
  });
}
