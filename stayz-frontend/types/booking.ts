import type { CancellationPolicy, PropertyType } from './accommodation';

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'EXPIRED';

export interface GuestCounts {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export function formatGuestSummary(counts: {
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  numberOfGuests?: number;
}): string {
  const adults = counts.adults ?? 0;
  const children = counts.children ?? 0;
  const infants = counts.infants ?? 0;
  const pets = counts.pets ?? 0;

  if (adults === 0 && children === 0 && infants === 0 && pets === 0) {
    const total = counts.numberOfGuests ?? 0;
    if (total <= 0) return 'Add guests';
    return `${total} guest${total !== 1 ? 's' : ''}`;
  }

  const parts: string[] = [];
  const mainGuests = adults + children;
  if (mainGuests > 0) {
    parts.push(`${mainGuests} guest${mainGuests !== 1 ? 's' : ''}`);
  }
  if (infants > 0) {
    parts.push(`${infants} infant${infants !== 1 ? 's' : ''}`);
  }
  if (pets > 0) {
    parts.push(`${pets} pet${pets !== 1 ? 's' : ''}`);
  }
  return parts.join(', ');
}

export function formatGuestBreakdown(counts: {
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  numberOfGuests?: number;
}): string {
  const adults = counts.adults ?? 0;
  const children = counts.children ?? 0;
  const infants = counts.infants ?? 0;
  const pets = counts.pets ?? 0;

  if (adults === 0 && children === 0 && infants === 0 && pets === 0) {
    const total = counts.numberOfGuests ?? 1;
    return `${total} guest${total !== 1 ? 's' : ''}`;
  }

  const parts: string[] = [];
  if (adults > 0) parts.push(`${adults} adult${adults !== 1 ? 's' : ''}`);
  if (children > 0) parts.push(`${children} child${children !== 1 ? 'ren' : ''}`);
  if (infants > 0) parts.push(`${infants} infant${infants !== 1 ? 's' : ''}`);
  if (pets > 0) parts.push(`${pets} pet${pets !== 1 ? 's' : ''}`);
  return parts.join(', ');
}

export type CouponStatus = 'ACTIVE' | 'USED' | 'EXPIRED';

export interface CompensationCoupon {
  id: number;
  code: string;
  discountPercent: number;
  originalCity?: string | null;
  originalCheckInDate?: string | null;
  originalCheckOutDate?: string | null;
  reason?: string | null;
  status: CouponStatus;
  expiresAt: string;
  usedAt?: string | null;
  usedBookingId?: number | null;
}

export interface SuggestedAlternative {
  id: number;
  title: string;
  city: string;
  country: string;
  propertyType: PropertyType;
  pricePerNight: number;
  originalTotal: number;
  discountedTotal: number;
  instantBook: boolean;
  averageRating?: number | null;
  primaryPhotoUrl?: string | null;
  maxCapacity: number;
}

export interface BookingResponse {
  id: number;
  accommodationId: number;
  accommodationTitle: string;
  accommodationCity: string;
  hostId: number;
  hostName: string;
  guestId: number;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  nights: number;
  pricePerNight: number;
  totalPrice: number;
  platformFee?: number;
  hostPayout?: number;
  discountAmount?: number | null;
  couponCode?: string | null;
  nonRefundable?: boolean;
  cancellationPolicy?: CancellationPolicy;
  refundAmount?: number | null;
  cancellationReason?: string | null;
  status: BookingStatus;
  creationDate: string;
  paid?: boolean;
  compensationCoupon?: CompensationCoupon | null;
  suggestedAlternatives?: SuggestedAlternative[];
}

export interface BookingRequest {
  accommodationId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests?: number;
  adults: number;
  children?: number;
  infants?: number;
  pets?: number;
  nonRefundable?: boolean;
  couponCode?: string;
}
