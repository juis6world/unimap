import { apiClient } from '@/lib/api-client';
import type { SavedRoom, SavedRoute } from '@/types/api.types';

export type SaveRoomInput = {
  buildingCode: string;
  codeId: string;
  floorNumber?: number;
  label?: string | null;
  category?: string | null;
};

export type SaveRouteInput = {
  buildingCode: string;
  fromRoomCode: string;
  toRoomCode: string;
  fromLabel?: string | null;
  toLabel?: string | null;
  totalDistance?: number;
  floorsTraversed?: number[];
};

export const savedService = {
  async listRooms(): Promise<SavedRoom[]> {
    const { data } = await apiClient.get<{ items: SavedRoom[] }>('/saved/rooms');
    return data.items;
  },

  async saveRoom(input: SaveRoomInput): Promise<SavedRoom> {
    const { data } = await apiClient.post<SavedRoom>('/saved/rooms', input);
    return data;
  },

  async deleteRoom(id: string): Promise<void> {
    await apiClient.delete(`/saved/rooms/${encodeURIComponent(id)}`);
  },

  async listRoutes(): Promise<SavedRoute[]> {
    const { data } = await apiClient.get<{ items: SavedRoute[] }>('/saved/routes');
    return data.items;
  },

  async saveRoute(input: SaveRouteInput): Promise<SavedRoute> {
    const { data } = await apiClient.post<SavedRoute>('/saved/routes', input);
    return data;
  },

  async deleteRoute(id: string): Promise<void> {
    await apiClient.delete(`/saved/routes/${encodeURIComponent(id)}`);
  },
};
