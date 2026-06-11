import { apiClient } from '@/lib/api-client';
import type {
  HistoryListResponse,
  HistoryPathItem,
  HistoryRoomSearchItem,
} from '@/types/api.types';

export const historyService = {
  /**
   * Record a confirmed, meaningful search query (a picked room's label or an
   * explicitly confirmed query) — suggestion keystrokes are never recorded.
   */
  async recordRoomSearch(query: string, buildingCode?: string): Promise<void> {
    await apiClient.post('/history/room-search', { query, buildingCode });
  },

  async listRoomSearch(limit?: number): Promise<HistoryRoomSearchItem[]> {
    const { data } = await apiClient.get<HistoryListResponse<HistoryRoomSearchItem>>(
      '/history/room-search',
      { params: { limit } },
    );
    return data.items;
  },

  async listPath(limit?: number): Promise<HistoryPathItem[]> {
    const { data } = await apiClient.get<HistoryListResponse<HistoryPathItem>>('/history/path', {
      params: { limit },
    });
    return data.items;
  },
};
