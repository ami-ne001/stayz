import { apiClient } from './client';
import {
  WishlistSummaryResponse,
  WishlistDetailResponse,
  WishlistAccommodationStatusResponse,
  WishlistToggleItemResponse,
  WishlistCreateRequest,
  WishlistUpdateRequest,
} from '@/types';

export const wishlistsApi = {
  getMyWishlists: async (): Promise<WishlistSummaryResponse[]> => {
    const response = await apiClient.get<WishlistSummaryResponse[]>('/wishlists');
    return response.data;
  },

  create: async (data: WishlistCreateRequest): Promise<WishlistSummaryResponse> => {
    const response = await apiClient.post<WishlistSummaryResponse>('/wishlists', data);
    return response.data;
  },

  getById: async (id: number): Promise<WishlistDetailResponse> => {
    const response = await apiClient.get<WishlistDetailResponse>(`/wishlists/${id}`);
    return response.data;
  },

  update: async (id: number, data: WishlistUpdateRequest): Promise<WishlistSummaryResponse> => {
    const response = await apiClient.put<WishlistSummaryResponse>(`/wishlists/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/wishlists/${id}`);
  },

  addAccommodation: async (wishlistId: number, accommodationId: number): Promise<void> => {
    await apiClient.post(`/wishlists/${wishlistId}/accommodations/${accommodationId}`);
  },

  removeAccommodation: async (wishlistId: number, accommodationId: number): Promise<void> => {
    await apiClient.delete(`/wishlists/${wishlistId}/accommodations/${accommodationId}`);
  },

  toggleAccommodation: async (
    wishlistId: number,
    accommodationId: number
  ): Promise<WishlistToggleItemResponse> => {
    const response = await apiClient.post<WishlistToggleItemResponse>(
      `/wishlists/${wishlistId}/accommodations/${accommodationId}/toggle`
    );
    return response.data;
  },

  getAccommodationStatus: async (
    accommodationId: number
  ): Promise<WishlistAccommodationStatusResponse> => {
    const response = await apiClient.get<WishlistAccommodationStatusResponse>(
      `/wishlists/accommodation/${accommodationId}/status`
    );
    return response.data;
  },

  getSavedAccommodationIds: async (): Promise<number[]> => {
    const response = await apiClient.get<number[]>('/wishlists/saved-ids');
    return response.data;
  },
};
