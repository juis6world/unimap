'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { savedKeys } from '@/constants/query-keys';
import {
  savedService,
  type SaveRoomInput,
  type SaveRouteInput,
} from '@/services/api/saved.service';
import type { SavedRoom, SavedRoute } from '@/types/api.types';

export function useSavedRooms(enabled: boolean) {
  return useQuery({
    queryKey: savedKeys.rooms(),
    queryFn: () => savedService.listRooms(),
    enabled,
    staleTime: 30_000,
  });
}

export function useSavedRoutes(enabled: boolean) {
  return useQuery({
    queryKey: savedKeys.routes(),
    queryFn: () => savedService.listRoutes(),
    enabled,
    staleTime: 30_000,
  });
}

export function useSaveRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveRoomInput) => savedService.saveRoom(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: savedKeys.rooms() }),
  });
}

export function useDeleteSavedRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => savedService.deleteRoom(id),
    // Optimistically drop the row so the list reacts instantly to the click.
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: savedKeys.rooms() });
      const previous = qc.getQueryData<SavedRoom[]>(savedKeys.rooms());
      qc.setQueryData<SavedRoom[]>(savedKeys.rooms(), (old) =>
        (old ?? []).filter((room) => room.id !== id),
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) qc.setQueryData(savedKeys.rooms(), context.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: savedKeys.rooms() }),
  });
}

export function useSaveRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveRouteInput) => savedService.saveRoute(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: savedKeys.routes() }),
  });
}

export function useDeleteSavedRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => savedService.deleteRoute(id),
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: savedKeys.routes() });
      const previous = qc.getQueryData<SavedRoute[]>(savedKeys.routes());
      qc.setQueryData<SavedRoute[]>(savedKeys.routes(), (old) =>
        (old ?? []).filter((route) => route.id !== id),
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) qc.setQueryData(savedKeys.routes(), context.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: savedKeys.routes() }),
  });
}
