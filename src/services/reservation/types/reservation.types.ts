import type { HydratedDocument, Types } from 'mongoose';

export const RESERVATION_STATUSES = [
  'WAITING',
  'CANCELLED',
  'FULFILLED',
  'EXPIRED',
] as const;
export const RESERVATION_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'requestedAt',
  'queuePosition',
] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];
export type ReservationSortField = (typeof RESERVATION_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export type ReservationMemberSnapshot = {
  memberCode: string;
  fullName: string;
  email: string;
};

export type ReservationBookSnapshot = {
  title: string;
  isbn?: string | null;
  authors: string[];
};

export type Reservation = {
  _id: Types.ObjectId;
  reservationCode: string;
  memberId: Types.ObjectId;
  bookId: Types.ObjectId;
  status: ReservationStatus;
  queuePosition: number;
  requestedAt: Date;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  fulfilledAt?: Date | null;
  notes?: string | null;
  memberSnapshot: ReservationMemberSnapshot;
  bookSnapshot: ReservationBookSnapshot;
  createdAt: Date;
  updatedAt: Date;
};

export type ReservationDocument = HydratedDocument<Reservation>;

export type CreateReservationInput = {
  memberId: string;
  bookId: string;
  notes?: string;
};

export type CancelReservationInput = {
  reason?: string;
};

export type ReservationListFilters = {
  page: number;
  limit: number;
  memberId?: string;
  bookId?: string;
  status?: ReservationStatus;
  sortBy: ReservationSortField;
  sortOrder: SortOrder;
};

export type CreateReservationRecordInput = {
  reservationCode: string;
  memberId: Types.ObjectId;
  bookId: Types.ObjectId;
  status: ReservationStatus;
  queuePosition: number;
  requestedAt: Date;
  notes?: string | null;
  memberSnapshot: ReservationMemberSnapshot;
  bookSnapshot: ReservationBookSnapshot;
};

export type ReservationResponse = {
  id: string;
  reservationCode: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    email: string;
  };
  book: {
    id: string;
    title: string;
    isbn?: string | null;
    authors: string[];
  };
  status: ReservationStatus;
  queuePosition: number;
  requestedAt: Date;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  fulfilledAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedReservations = {
  items: ReservationResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};
