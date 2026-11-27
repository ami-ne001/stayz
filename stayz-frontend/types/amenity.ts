export interface Amenity {
  id: number;
  name: string;
  icon?: string | null;
  usageCount?: number;
}

export interface AmenityRequest {
  name: string;
  icon?: string | null;
}
