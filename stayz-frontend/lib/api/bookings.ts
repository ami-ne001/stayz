import { apiClient } from './client';
import { BookingRequest, BookingResponse } from '@/types';

export const bookingsApi = {
  create: async (data: BookingRequest): Promise<BookingResponse> => {
    const response = await apiClient.post<BookingResponse>('/bookings', data);
    return response.data;
  },

  getMyBookings: async (): Promise<BookingResponse[]> => {
    const response = await apiClient.get<BookingResponse[]>('/bookings/my-bookings');
    return response.data;
  },

  getHostBookings: async (): Promise<BookingResponse[]> => {
    const response = await apiClient.get<BookingResponse[]>('/bookings/host');
    return response.data;
  },

  getById: async (id: number): Promise<BookingResponse> => {
    const response = await apiClient.get<BookingResponse>(`/bookings/${id}`);
    return response.data;
  },

  confirm: async (id: number): Promise<BookingResponse> => {
    const response = await apiClient.put<BookingResponse>(`/bookings/${id}/confirm`);
    return response.data;
  },

  reject: async (id: number): Promise<BookingResponse> => {
    const response = await apiClient.put<BookingResponse>(`/bookings/${id}/reject`);
    return response.data;
  },

  cancel: async (id: number): Promise<BookingResponse> => {
    const response = await apiClient.put<BookingResponse>(`/bookings/${id}/cancel`);
    return response.data;
  },
};
