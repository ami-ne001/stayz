export interface AccommodationReviewRequest {
  rating: number; // 1 to 5
  comment?: string;
}

export interface GuestReviewRequest {
  guestRating: number; // 1 to 5
  guestComment?: string;
}

export interface AccommodationReviewResponse {
  id: number;
  bookingId: number;
  guestId: number;
  guestName: string;
  rating: number;
  comment?: string;
  creationDate: string;
}

export interface AccommodationReviewsSummaryResponse {
  accommodationId: number;
  averageRating: number | null;
  totalReviews: number;
  reviews: AccommodationReviewResponse[];
}

export interface BookingReviewStatusResponse {
  bookingId: number;
  canGuestReview: boolean;
  hasGuestReviewed: boolean;
  guestRating?: number;
  guestComment?: string;
  canHostReview: boolean;
  hasHostReviewed: boolean;
  hostRating?: number;
  hostComment?: string;
}
