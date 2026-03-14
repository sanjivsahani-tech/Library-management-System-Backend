import type { HydratedDocument, Types } from 'mongoose';

export const FINE_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID'] as const;
export const PAYMENT_METHODS = ['CASH', 'CARD', 'ONLINE', 'OTHER'] as const;
export const FINE_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'calculatedAt',
  'amount',
  'outstandingAmount',
] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type FineStatus = (typeof FINE_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type FineSortField = (typeof FINE_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export type FineMemberSnapshot = {
  memberCode: string;
  fullName: string;
  email: string;
};

export type FineTransactionSnapshot = {
  transactionCode: string;
  bookTitle: string;
  dueDate: Date;
  returnDate?: Date | null;
};

export type FinePaymentEntry = {
  amount: number;
  paidAt: Date;
  paymentMethod: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
  receivedByUserId: Types.ObjectId;
};

export type Fine = {
  _id: Types.ObjectId;
  fineCode: string;
  memberId: Types.ObjectId;
  transactionId: Types.ObjectId;
  status: FineStatus;
  overdueDays: number;
  ratePerDay: number;
  amount: number;
  amountPaid: number;
  outstandingAmount: number;
  calculatedAt: Date;
  paidAt?: Date | null;
  notes?: string | null;
  memberSnapshot: FineMemberSnapshot;
  transactionSnapshot: FineTransactionSnapshot;
  payments: FinePaymentEntry[];
  createdAt: Date;
  updatedAt: Date;
};

export type FineDocument = HydratedDocument<Fine>;

export type CalculateFineInput = {
  ratePerDay?: number;
  referenceDate?: Date;
};

export type CreateFineInput = {
  ratePerDay?: number;
  notes?: string;
};

export type MarkFineAsPaidInput = {
  amount: number;
  paidAt?: Date;
  paymentMethod: PaymentMethod;
  reference?: string;
  notes?: string;
};

export type FineListFilters = {
  page: number;
  limit: number;
  memberId?: string;
  transactionId?: string;
  status?: FineStatus;
  sortBy: FineSortField;
  sortOrder: SortOrder;
};

export type FineCalculationResponse = {
  transactionId: string;
  transactionCode: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    email: string;
  };
  book: {
    id: string;
    title: string;
  };
  dueDate: Date;
  effectiveDate: Date;
  overdueDays: number;
  ratePerDay: number;
  amount: number;
  canGenerateFine: boolean;
};

export type CreateFineRecordInput = {
  fineCode: string;
  memberId: Types.ObjectId;
  transactionId: Types.ObjectId;
  status: FineStatus;
  overdueDays: number;
  ratePerDay: number;
  amount: number;
  amountPaid: number;
  outstandingAmount: number;
  calculatedAt: Date;
  notes?: string | null;
  memberSnapshot: FineMemberSnapshot;
  transactionSnapshot: FineTransactionSnapshot;
  payments: FinePaymentEntry[];
};

export type FineResponse = {
  id: string;
  fineCode: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    email: string;
  };
  transaction: {
    id: string;
    transactionCode: string;
    bookTitle: string;
    dueDate: Date;
    returnDate?: Date | null;
  };
  status: FineStatus;
  overdueDays: number;
  ratePerDay: number;
  amount: number;
  amountPaid: number;
  outstandingAmount: number;
  calculatedAt: Date;
  paidAt?: Date | null;
  notes?: string | null;
  payments: Array<{
    amount: number;
    paidAt: Date;
    paymentMethod: PaymentMethod;
    reference?: string | null;
    notes?: string | null;
    receivedByUserId: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedFines = {
  items: FineResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};
