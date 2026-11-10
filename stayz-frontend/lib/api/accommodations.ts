import { apiClient } from './client';
import {
  AccommodationRequest,
  AccommodationResponse,
  AccommodationSearchParams,
  AccommodationCalendarResponse,
} from '@/types';

export const accommodationsApi = {
  getPublished: async (): Promise<AccommodationResponse[]> => {
    const response = await apiClient.get<AccommodationResponse[]>('/accommodations');
    return response.data;
  },

  getById: async (id: number): Promise<AccommodationResponse> => {
    const response = await apiClient.get<AccommodationResponse>(`/accommodations/${id}`);
    return response.data;
  },

  getCalendar: async (id: number): Promise<AccommodationCalendarResponse> => {
    const response = await apiClient.get<AccommodationCalendarResponse>(`/accommodations/${id}/calendar`);
    return response.data;
  },

  search: async (params: AccommodationSearchParams): Promise<AccommodationResponse[]> => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== '' && v !== null)
    );
    const response = await apiClient.get<AccommodationResponse[]>('/accommodations/search', {
      params: cleanParams,
    });
    return response.data;
  },

  getMyListings: async (): Promise<AccommodationResponse[]> => {
    const response = await apiClient.get<AccommodationResponse[]>('/accommodations/my-listings');
    return response.data;
  },

  create: async (data: AccommodationRequest): Promise<AccommodationResponse> => {
    const response = await apiClient.post<AccommodationResponse>('/accommodations', data);
    return response.data;
  },

  update: async (id: number, data: AccommodationRequest): Promise<AccommodationResponse> => {
    const response = await apiClient.put<AccommodationResponse>(`/accommodations/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/accommodations/${id}`);
  },
};
