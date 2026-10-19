import { AccommodationResponse } from './accommodation';

export interface WishlistSummaryResponse {
  id: number;
  name: string;
  itemCount: number;
  coverPhotoUrl: string | null;
  containsAccommodation?: boolean;
  creationDate: string;
}

export interface WishlistDetailResponse {
  id: number;
  name: string;
  totalAccommodations: number;
  accommodations: AccommodationResponse[];
  creationDate: string;
}

export interface WishlistAccommodationStatusResponse {
  accommodationId: number;
  isSaved: boolean;
  savedWishlistIds: number[];
  wishlists: WishlistSummaryResponse[];
}

export interface WishlistToggleItemResponse {
  wishlistId: number;
  accommodationId: number;
  isSavedInWishlist: boolean;
  message: string;
}

export interface WishlistCreateRequest {
  name: string;
}

export interface WishlistUpdateRequest {
  name: string;
}
