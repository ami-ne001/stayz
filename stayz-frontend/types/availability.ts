export type AvailabilityType = 'OPEN' | 'BLOCKED';

export interface AvailabilityResponse {
  id: number;
  accommodationId: number;
  startDate: string;
  endDate: string;
  type: AvailabilityType;
}

export interface AvailabilityRequest {
  startDate: string;
  endDate: string;
  type: AvailabilityType;
}

export interface DateRangeResponse {
  startDate: string;
  endDate: string;
  reason?: 'BLOCKED' | 'RESERVED' | 'OPEN';
}

export interface AccommodationCalendarResponse {
  accommodationId: number;
  advanceNoticeDays?: number;
  minNights: number;
  maxNights: number;
  availabilityWindow?: string;
  earliestCheckIn?: string;
  maxSelectableDate?: string;
  blockedRanges: DateRangeResponse[];
  openRanges: DateRangeResponse[];
}
