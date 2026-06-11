import { apiClient } from '@/lib/api-client';
import type { CreateEventInput, EventItem } from '@/types/api.types';

export const eventsService = {
  async list(params?: { buildingCode?: string; upcoming?: boolean }): Promise<EventItem[]> {
    const { data } = await apiClient.get<{ items: EventItem[] }>('/events', {
      params: {
        buildingCode: params?.buildingCode || undefined,
        upcoming: params?.upcoming ? 'true' : undefined,
      },
    });
    return data.items;
  },

  async upcoming(): Promise<EventItem | null> {
    const { data } = await apiClient.get<{ event: EventItem | null }>('/events/upcoming');
    return data.event;
  },

  async detail(id: string): Promise<EventItem> {
    const { data } = await apiClient.get<EventItem>(`/events/${encodeURIComponent(id)}`);
    return data;
  },

  async create(input: CreateEventInput): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>('/events', input);
    return data;
  },

  async update(id: string, input: Partial<CreateEventInput>): Promise<EventItem> {
    const { data } = await apiClient.patch<EventItem>(`/events/${encodeURIComponent(id)}`, input);
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/events/${encodeURIComponent(id)}`);
  },
};
