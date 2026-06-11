import { apiClient } from '@/lib/api-client';
import type { GuestResponse, LoginResponse, MeResponse, RegisterResponse } from '@/types/api.types';

export const authService = {
  async me(): Promise<MeResponse> {
    const { data } = await apiClient.get<MeResponse>('/auth/me');
    return data;
  },

  async ensureGuest(): Promise<GuestResponse> {
    const { data } = await apiClient.post<GuestResponse>('/auth/guest');
    return data;
  },

  async login(payload: { email: string; password: string }): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  async register(payload: { email: string; password: string }): Promise<RegisterResponse> {
    const { data } = await apiClient.post<RegisterResponse>('/auth/register', payload);
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
