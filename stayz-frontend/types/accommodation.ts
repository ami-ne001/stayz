import type { Amenity } from './amenity';

export type PropertyType = 'APARTMENT' | 'HOUSE' | 'VILLA' | 'STUDIO';

export type SpaceType = 'ENTIRE_PLACE' | 'PRIVATE_ROOM' | 'SHARED_ROOM';

export type CancellationPolicy = 'FLEXIBLE' | 'MODERATE' | 'STRICT';

export const CANCELLATION_POLICY_META: Record<
  CancellationPolicy,
  { label: string; shortDesc: string; fullDesc: string }
> = {
  FLEXIBLE: {
    label: 'Flexible',
    shortDesc: 'Full refund up to 1 day before check-in',
    fullDesc: '100% refund if cancelled at least 1 day before check-in. No refund within 24 hours.',
  },
  MODERATE: {
    label: 'Moderate',
    shortDesc: 'Full refund 5+ days ahead; 50% up to 1 day',
    fullDesc:
      '100% refund up to 5 days before check-in, 50% refund between 1 and 5 days, and no refund within 24 hours.',
  },
  STRICT: {
    label: 'Strict',
    shortDesc: '50% refund up to 7 days before check-in',
    fullDesc: '50% refund if cancelled at least 7 days before check-in. No refund within 7 days.',
  },
};

export const SPACE_TYPE_LABELS: Record<SpaceType, string> = {
  ENTIRE_PLACE: 'Entire place',
  PRIVATE_ROOM: 'Private room',
  SHARED_ROOM: 'Shared room',
};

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
  spaceType?: SpaceType;
  address: string;
  city: string;
  postalCode?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  maxCapacity: number;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  pricePerNight: number;
  instantBook: boolean;
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  eventsAllowed?: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  additionalRules?: string;
  cancellationPolicy?: CancellationPolicy;
  nonRefundableOptionEnabled?: boolean;
  totalEarnings?: number | null;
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
  spaceType?: SpaceType;
  address: string;
  city: string;
  postalCode?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  maxCapacity: number;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  pricePerNight: number;
  instantBook?: boolean;
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  eventsAllowed?: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  additionalRules?: string;
  cancellationPolicy?: CancellationPolicy;
  nonRefundableOptionEnabled?: boolean;
  totalEarnings?: number | null;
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
