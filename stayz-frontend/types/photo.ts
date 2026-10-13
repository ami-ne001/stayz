export interface PhotoResponse {
  id: number;
  accommodationId: number;
  url: string;
  displayOrder: number;
}

export interface PhotoRequest {
  url: string;
  displayOrder: number;
}
