'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { eventsKeys } from '@/constants/query-keys';
import { eventsService } from '@/services/api/events.service';
import type { CreateEventInput, EventItem } from '@/types/api.types';

export function useEvents(buildingCode?: string) {
  return useQuery({
    queryKey: eventsKeys.list(buildingCode),
    queryFn: () => eventsService.list({ buildingCode }),
    staleTime: 30_000,
  });
}

export function useUpcomingEvent() {
  return useQuery({
    queryKey: eventsKeys.upcoming(),
    queryFn: () => eventsService.upcoming(),
    staleTime: 60_000,
    // The badge reflects "right now": re-ask periodically so an event that
    // starts/ends while the page is open swaps in without a refresh.
    refetchInterval: 60_000,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInput) => eventsService.create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: eventsKeys.all }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => eventsService.remove(id),
    // Optimistically remove the event from every cached event query (lists +
    // the "upcoming" single-event cache) so the UI reacts immediately.
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: eventsKeys.all });
      const previous = qc.getQueriesData({ queryKey: eventsKeys.all });
      qc.setQueriesData({ queryKey: eventsKeys.all }, (old: unknown) => {
        if (Array.isArray(old)) {
          return (old as EventItem[]).filter((event) => event.id !== id);
        }
        if (old && typeof old === 'object' && (old as EventItem).id === id) {
          return null;
        }
        return old;
      });
      return { previous };
    },
    onError: (_err, _id, context) => {
      context?.previous?.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: eventsKeys.all }),
  });
}
