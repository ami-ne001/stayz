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

  reorder: async (
    accommodationId: number,
    photoIds: number[]
  ): Promise<PhotoResponse[]> => {
    const response = await apiClient.put<PhotoResponse[]>(
      `/accommodations/${accommodationId}/photos/reorder`,
      photoIds
    );
    return response.data;
  },

  sync: async (
    accommodationId: number,
    urls: string[]
  ): Promise<PhotoResponse[]> => {
    const response = await apiClient.put<PhotoResponse[]>(
      `/accommodations/${accommodationId}/photos/sync`,
      urls
    );
    return response.data;
  },


  upload: async (
    accommodationId: number,
    files: File[]
  ): Promise<PhotoResponse[]> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    const response = await apiClient.post<PhotoResponse[]>(
      `/accommodations/${accommodationId}/photos/upload`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  uploadSingle: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ url: string }>(
      '/photos/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};
