import { apiClient } from '@/lib/api-client';
import { translateQueryForSearch } from '@/lib/room-l10n';
import type { RoomCategoriesResponse, RoomDetails, RoomSearchResponse } from '@/types/api.types';

export type SearchRoomsParams = {
  q?: string;
  buildingCode?: string;
  category?: string[];
  limit?: number;
  offset?: number;
};

export const roomsService = {
  async listCategories(): Promise<string[]> {
    const { data } = await apiClient.get<RoomCategoriesResponse>('/rooms/categories');
    return data.categories;
  },

  async searchRooms(params: SearchRoomsParams): Promise<RoomSearchResponse> {
    const { data } = await apiClient.get<RoomSearchResponse>('/rooms/search', {
      params: {
        // Ukrainian queries are mapped onto the English search haystack.
        q: params.q ? translateQueryForSearch(params.q) || params.q : undefined,
        buildingCode: params.buildingCode || undefined,
        category: params.category && params.category.length > 0 ? params.category : undefined,
        limit: params.limit,
        offset: params.offset,
      },
      // Serialize arrays as repeated keys (category=a&category=b), which the
      // backend Zod schema accepts, instead of the default category[]=a form.
      paramsSerializer: { indexes: null },
    });
    return data;
  },

  async getRoomDetails(buildingCode: string, codeId: string): Promise<RoomDetails> {
    const { data } = await apiClient.get<RoomDetails>(
      `/rooms/${encodeURIComponent(buildingCode)}/${encodeURIComponent(codeId)}`,
    );
    return data;
  },
};
