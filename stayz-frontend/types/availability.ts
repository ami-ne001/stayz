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
