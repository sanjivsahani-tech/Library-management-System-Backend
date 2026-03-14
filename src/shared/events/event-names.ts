export const DOMAIN_EVENT_NAMES = {
  AUTH_USER_REGISTERED: 'auth.user.registered',
  AUTH_USER_LOGGED_IN: 'auth.user.logged_in',
  MEMBER_CREATED: 'member.created',
  MEMBER_UPDATED: 'member.updated',
  MEMBER_DEACTIVATED: 'member.deactivated',
  BOOK_CREATED: 'catalog.book.created',
  BOOK_UPDATED: 'catalog.book.updated',
  BOOK_ARCHIVED: 'catalog.book.archived',
  BOOK_ISSUED: 'circulation.book.issued',
  BOOK_RETURNED: 'circulation.book.returned',
  BOOK_RENEWED: 'circulation.book.renewed',
  TRANSACTION_OVERDUE: 'circulation.transaction.overdue',
  RESERVATION_CREATED: 'reservation.created',
  RESERVATION_CANCELLED: 'reservation.cancelled',
  RESERVATION_AVAILABLE: 'reservation.available',
  FINE_CALCULATED: 'fine.calculated',
  FINE_CREATED: 'fine.created',
  FINE_PAID: 'fine.paid',
  NOTIFICATION_CREATED: 'notification.created',
  NOTIFICATION_SENT: 'notification.sent',
  REPORT_DASHBOARD_VIEWED: 'report.dashboard.viewed',
} as const;

export type DomainEventName =
  (typeof DOMAIN_EVENT_NAMES)[keyof typeof DOMAIN_EVENT_NAMES];
