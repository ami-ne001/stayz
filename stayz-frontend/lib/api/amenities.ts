import { apiClient } from './client';
import { Amenity, AmenityRequest } from '@/types';

export const amenitiesApi = {
  getAll: async (): Promise<Amenity[]> => {
    const response = await apiClient.get<Amenity[]>('/amenities');
    return response.data;
  },

  getById: async (id: number): Promise<Amenity> => {
    const response = await apiClient.get<Amenity>(`/amenities/${id}`);
    return response.data;
  },

  create: async (data: AmenityRequest): Promise<Amenity> => {
    const response = await apiClient.post<Amenity>('/amenities', data);
    return response.data;
  },

  update: async (id: number, data: AmenityRequest): Promise<Amenity> => {
    const response = await apiClient.put<Amenity>(`/amenities/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/amenities/${id}`);
  },
};
