export type NotificationType =
  | 'BOOKING_REQUEST'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_REJECTED'
  | 'BOOKING_CANCELLED'
  | 'BOOKING_EXPIRED'
  | 'NEW_REVIEW';

export interface NotificationItem {
  id: number;
  type: NotificationType;
  message: string;
  link?: string | null;
  isRead: boolean;
  creationDate: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}
