import { Role } from './auth';
import { PropertyType } from './accommodation';
import { AccommodationReviewResponse } from './review';

export interface HostListingCardResponse {
  id: number;
  title: string;
  city: string;
  country: string;
  propertyType: PropertyType;
  pricePerNight: number;
  averageRating?: number | null;
  primaryPhotoUrl?: string | null;
}

export interface GuestCommentResponse {
  hostId: number;
  hostName: string;
  comment: string;
  date: string;
}

export interface PublicProfileResponse {
  id: number;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  role: Role;
  bio?: string | null;
  location?: string | null;
  occupation?: string | null;
  languages?: string | null;
  registrationDate: string;

  // Host-specific
  totalListings?: number | null;
  averageHostRating?: number | null;
  totalHostReviews?: number | null;
  listings?: HostListingCardResponse[];
  guestReviews?: AccommodationReviewResponse[];

  // Guest-specific
  averageGuestRating?: number | null;
  hostReviews?: GuestCommentResponse[];
}
