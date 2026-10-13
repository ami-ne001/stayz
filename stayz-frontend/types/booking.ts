export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'EXPIRED';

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
  nights: number;
  pricePerNight: number;
  totalPrice: number;
  status: BookingStatus;
  creationDate: string;
}

export interface BookingRequest {
  accommodationId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
}
