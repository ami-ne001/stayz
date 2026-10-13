import { apiClient } from './client';
import { AvailabilityRequest, AvailabilityResponse } from '@/types';

export const availabilitiesApi = {
  getByAccommodation: async (
    accommodationId: number
  ): Promise<AvailabilityResponse[]> => {
    const response = await apiClient.get<AvailabilityResponse[]>(
      `/accommodations/${accommodationId}/availabilities`
    );
    return response.data;
  },

  create: async (
    accommodationId: number,
    data: AvailabilityRequest
  ): Promise<AvailabilityResponse> => {
    const response = await apiClient.post<AvailabilityResponse>(
      `/accommodations/${accommodationId}/availabilities`,
      data
    );
    return response.data;
  },

  update: async (
    accommodationId: number,
    id: number,
    data: AvailabilityRequest
  ): Promise<AvailabilityResponse> => {
    const response = await apiClient.put<AvailabilityResponse>(
      `/accommodations/${accommodationId}/availabilities/${id}`,
      data
    );
    return response.data;
  },

  delete: async (accommodationId: number, id: number): Promise<void> => {
    await apiClient.delete(`/accommodations/${accommodationId}/availabilities/${id}`);
  },
};
