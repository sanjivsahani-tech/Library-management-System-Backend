export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
export const MEMBER_CODE_REGEX = /^[A-Z0-9-]+$/i;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ISBN_REGEX = /^[A-Z0-9-]+$/i;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export const MEMBER_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const MEMBERSHIP_TYPES = ['PUBLIC', 'STUDENT', 'FACULTY', 'STAFF'] as const;
export const CATEGORY_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const BOOK_STATUSES = ['ACTIVE', 'INACTIVE', 'ARCHIVED'] as const;
export const BOOK_AVAILABILITY = ['available', 'unavailable'] as const;
export const TRANSACTION_STATUSES = ['ISSUED', 'OVERDUE', 'RETURNED'] as const;
export const RESERVATION_STATUSES = ['WAITING', 'CANCELLED', 'FULFILLED', 'EXPIRED'] as const;
export const FINE_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID'] as const;
export const PAYMENT_METHODS = ['CASH', 'CARD', 'ONLINE', 'OTHER'] as const;
export const NOTIFICATION_TYPES = [
  'DUE_REMINDER',
  'OVERDUE_ALERT',
  'RESERVATION_AVAILABLE',
  'GENERIC',
] as const;
export const NOTIFICATION_CHANNELS = ['EMAIL', 'SMS', 'IN_APP'] as const;
export const NOTIFICATION_STATUSES = [
  'PENDING',
  'QUEUED',
  'SENT',
  'FAILED',
  'CANCELLED',
] as const;
