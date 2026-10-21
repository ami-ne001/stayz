import { apiClient } from './client';
import {
  AccommodationReviewRequest,
  AccommodationReviewResponse,
  AccommodationReviewsSummaryResponse,
  GuestReviewRequest,
  BookingReviewStatusResponse,
} from '@/types';

export const reviewsApi = {
  getAccommodationReviews: async (
    accommodationId: number
  ): Promise<AccommodationReviewsSummaryResponse> => {
    const response = await apiClient.get<AccommodationReviewsSummaryResponse>(
      `/reviews/accommodation/${accommodationId}`
    );
    return response.data;
  },

  createAccommodationReview: async (
    bookingId: number,
    data: AccommodationReviewRequest
  ): Promise<AccommodationReviewResponse> => {
    const response = await apiClient.post<AccommodationReviewResponse>(
      `/reviews/accommodation/${bookingId}`,
      data
    );
    return response.data;
  },

  createGuestReview: async (
    bookingId: number,
    data: GuestReviewRequest
  ): Promise<void> => {
    await apiClient.post(`/reviews/guest/${bookingId}`, data);
  },

  getBookingReviewStatus: async (
    bookingId: number
  ): Promise<BookingReviewStatusResponse> => {
    const response = await apiClient.get<BookingReviewStatusResponse>(
      `/reviews/booking/${bookingId}`
    );
    return response.data;
  },

  deleteReview: async (id: number): Promise<void> => {
    await apiClient.delete(`/reviews/${id}`);
  },
};
