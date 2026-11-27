import type { Amenity } from './amenity';

export type PropertyType = 'APARTMENT' | 'HOUSE' | 'VILLA' | 'STUDIO';

export type AvailabilityWindow =
  | 'MONTHS_3'
  | 'MONTHS_6'
  | 'MONTHS_9'
  | 'MONTHS_12'
  | 'UNAVAILABLE_BY_DEFAULT';

export type PublicationStatus = 'DRAFT' | 'PUBLISHED' | 'SUSPENDED';

export interface AccommodationResponse {
  id: number;
  hostId: number;
  hostFirstName?: string;
  hostLastName?: string;
  hostAvatarUrl?: string | null;
  hostBio?: string | null;
  hostLocation?: string | null;
  hostOccupation?: string | null;
  hostLanguages?: string | null;
  hostMemberSince?: string | null;
  hostAverageRating?: number | null;
  hostTotalReviews?: number | null;
  title: string;
  description?: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  postalCode?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  maxCapacity: number;
  pricePerNight: number;
  instantBook: boolean;
  petsAllowed?: boolean;
  availabilityWindow: AvailabilityWindow;
  advanceNoticeDays: number;
  minNights: number;
  maxNights: number;
  publicationStatus: PublicationStatus;
  creationDate: string;
  photoUrls: string[];
  amenityNames: string[];
  amenities?: Amenity[];
  averageRating?: number | null;
}

export interface AccommodationRequest {
  title: string;
  description?: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  postalCode?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  maxCapacity: number;
  pricePerNight: number;
  instantBook?: boolean;
  petsAllowed?: boolean;
  availabilityWindow: AvailabilityWindow;
  advanceNoticeDays?: number;
  minNights?: number;
  maxNights: number;
  amenityIds?: number[];
  publicationStatus?: PublicationStatus;
}

export interface AccommodationSearchParams {
  city?: string;
  guests?: number;
  checkIn?: string;
  checkOut?: string;
  minPrice?: number;
  maxPrice?: number;
  instantBook?: boolean;
  petsAllowed?: boolean;
}
