import { apiClient } from './client';

export interface CreatePaymentIntentRequest {
  bookingId?: number;
  accommodationId?: number;
  checkInDate?: string;
  checkOutDate?: string;
  numberOfGuests?: number;
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  nonRefundable?: boolean;
  couponCode?: string;
}

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  publishableKey: string;
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  couponCode?: string;
  currency: string;
  nights: number;
  pricePerNight: number;
  simulated: boolean;
}

export interface ConfirmBookingPaymentRequest {
  bookingId?: number;
  accommodationId?: number;
  checkInDate?: string;
  checkOutDate?: string;
  numberOfGuests?: number;
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  nonRefundable?: boolean;
  couponCode?: string;
  paymentIntentId: string;
  cardLast4?: string;
}

export interface PaymentResponse {
  id: number;
  bookingId: number;
  amount: number;
  currency: string;
  paymentMethod: 'SIMULATED_CARD' | 'STRIPE_CARD';
  paymentStatus: 'PENDING' | 'VALIDATED' | 'FAILED' | 'REFUNDED';
  stripePaymentIntentId?: string;
  cardLast4?: string;
  transactionDate: string;
}

export interface InvoiceResponse {
  invoiceNumber: string;
  issueDate: string;
  status: 'PENDING' | 'VALIDATED' | 'FAILED' | 'REFUNDED';
  amountPaid: number;
  currency: string;
  paymentMethod: 'SIMULATED_CARD' | 'STRIPE_CARD';
  cardLast4?: string;
  transactionReference?: string;

  bookingId: number;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  numberOfGuests: number;
  pricePerNight: number;
  platformFee?: number;
  discountAmount?: number;
  couponCode?: string;
  nonRefundable?: boolean;
  totalAmount: number;

  guestId: number;
  guestName: string;
  guestEmail: string;

  hostId: number;
  hostName: string;
  accommodationId: number;
  accommodationTitle: string;
  accommodationAddress: string;
  accommodationCity: string;
  accommodationCountry: string;
}

export const paymentsApi = {
  createIntent: async (data: CreatePaymentIntentRequest): Promise<PaymentIntentResponse> => {
    const res = await apiClient.post<PaymentIntentResponse>('/payments/create-intent', data);
    return res.data;
  },

  confirm: async (data: ConfirmBookingPaymentRequest): Promise<PaymentResponse> => {
    const res = await apiClient.post<PaymentResponse>('/payments/confirm', data);
    return res.data;
  },

  getByBookingId: async (bookingId: number): Promise<PaymentResponse> => {
    const res = await apiClient.get<PaymentResponse>(`/payments/booking/${bookingId}`);
    return res.data;
  },

  getInvoice: async (bookingId: number): Promise<InvoiceResponse> => {
    const res = await apiClient.get<InvoiceResponse>(`/payments/booking/${bookingId}/invoice`);
    return res.data;
  },
};

