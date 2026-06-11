'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { historyKeys } from '@/constants/query-keys';
import { wayfindingService } from '@/services/api/wayfinding.service';

type FindPathInput = {
  buildingCode: string;
  from: string;
  to: string;
  /** Pass false when replaying a route from history/saved (no re-recording). */
  record?: boolean;
};

export function useFindPath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ buildingCode, from, to, record }: FindPathInput) =>
      wayfindingService.findPath(buildingCode, from, to, { record }),
    onSuccess: (_result, variables) => {
      // The backend records path history for authenticated users.
      if (variables.record !== false) {
        void queryClient.invalidateQueries({ queryKey: historyKeys.path() });
      }
    },
  });
}
