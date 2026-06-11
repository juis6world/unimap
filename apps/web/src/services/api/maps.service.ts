import { apiClient } from '@/lib/api-client';
import type { BuildingSummary, FloorGraph } from '@/types/api.types';

export const mapsService = {
  async listBuildings(): Promise<BuildingSummary[]> {
    const { data } = await apiClient.get<BuildingSummary[]>('/maps/buildings');
    return data;
  },

  async getBuilding(code: string): Promise<BuildingSummary> {
    const { data } = await apiClient.get<BuildingSummary>(`/maps/buildings/${code}`);
    return data;
  },

  async getFloorGraph(code: string, floor: number): Promise<FloorGraph> {
    const { data } = await apiClient.get<FloorGraph>(`/maps/buildings/${code}/floors/${floor}`);
    return data;
  },
};
