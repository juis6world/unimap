import { apiClient } from '@/lib/api-client';
import type { FindPathResult } from '@/types/api.types';

export const wayfindingService = {
  /**
   * Finds the shortest accessible path between two rooms (by SVG room codeId,
   * e.g. "33-01-01-001") within a building, using the backend A* service.
   * `record=false` replays a route (history/saved) without re-recording it.
   */
  async findPath(
    buildingCode: string,
    from: string,
    to: string,
    options?: { record?: boolean },
  ): Promise<FindPathResult> {
    const { data } = await apiClient.post<FindPathResult>(
      `/maps/buildings/${encodeURIComponent(buildingCode)}/path`,
      { from, to, record: options?.record ?? true },
    );
    return data;
  },
};
