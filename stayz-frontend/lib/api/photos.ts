import { apiClient } from './client';
import { PhotoRequest, PhotoResponse } from '@/types';

export const photosApi = {
  getByAccommodation: async (accommodationId: number): Promise<PhotoResponse[]> => {
    const response = await apiClient.get<PhotoResponse[]>(
      `/accommodations/${accommodationId}/photos`
    );
    return response.data;
  },

  create: async (accommodationId: number, data: PhotoRequest): Promise<PhotoResponse> => {
    const response = await apiClient.post<PhotoResponse>(
      `/accommodations/${accommodationId}/photos`,
      data
    );
    return response.data;
  },

  update: async (
    accommodationId: number,
    photoId: number,
    data: PhotoRequest
  ): Promise<PhotoResponse> => {
    const response = await apiClient.put<PhotoResponse>(
      `/accommodations/${accommodationId}/photos/${photoId}`,
      data
    );
    return response.data;
  },

  delete: async (accommodationId: number, photoId: number): Promise<void> => {
    await apiClient.delete(`/accommodations/${accommodationId}/photos/${photoId}`);
  },
};
