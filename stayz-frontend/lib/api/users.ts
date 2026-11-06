import { apiClient } from './client';
import { PublicProfileResponse } from '@/types';

export const usersApi = {
  getPublicProfile: async (id: number): Promise<PublicProfileResponse> => {
    const response = await apiClient.get<PublicProfileResponse>(`/users/${id}/public-profile`);
    return response.data;
  },
};

