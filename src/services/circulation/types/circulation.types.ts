import type { HydratedDocument, Types } from 'mongoose';

export const TRANSACTION_STATUSES = ['ISSUED', 'OVERDUE', 'RETURNED'] as const;
export const FINE_TRIGGER_STATUSES = ['NONE', 'PENDING', 'GENERATED'] as const;
export const TRANSACTION_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'issueDate',
  'dueDate',
  'returnDate',
] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];
export type FineTriggerStatus = (typeof FINE_TRIGGER_STATUSES)[number];
export type TransactionSortField = (typeof TRANSACTION_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export type TransactionMemberSnapshot = {
  memberCode: string;
  fullName: string;
  email: string;
};

export type TransactionBookSnapshot = {
  title: string;
  isbn?: string | null;
  authors: string[];
};

export type RenewalHistoryEntry = {
  renewedAt: Date;
  previousDueDate: Date;
  newDueDate: Date;
  renewedByUserId: Types.ObjectId;
};

export type Transaction = {
  _id: Types.ObjectId;
  transactionCode: string;
  memberId: Types.ObjectId;
  bookId: Types.ObjectId;
  issuedByUserId: Types.ObjectId;
  returnedByUserId?: Types.ObjectId | null;
  issueDate: Date;
  dueDate: Date;
  returnDate?: Date | null;
  status: TransactionStatus;
  renewalCount: number;
  maxRenewals: number;
  lastRenewedAt?: Date | null;
  notes?: string | null;
  fineTriggerStatus: FineTriggerStatus;
  fineTriggerMarkedAt?: Date | null;
  memberSnapshot: TransactionMemberSnapshot;
  bookSnapshot: TransactionBookSnapshot;
  renewalHistory: RenewalHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
};

export type TransactionDocument = HydratedDocument<Transaction>;

export type IssueBookInput = {
  memberId: string;
  bookId: string;
  dueDate?: Date;
  loanDays?: number;
  notes?: string;
  maxRenewals?: number;
};

export type ReturnBookInput = {
  returnDate?: Date;
};

export type RenewBookInput = {
  dueDate?: Date;
  extendDays?: number;
};

export type TransactionListFilters = {
  page: number;
  limit: number;
  memberId?: string;
  bookId?: string;
  status?: TransactionStatus;
  sortBy: TransactionSortField;
  sortOrder: SortOrder;
};

export type OverdueTransactionListFilters = Omit<TransactionListFilters, 'status'>;

export type TransactionResponse = {
  id: string;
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
    isbn?: string | null;
    authors: string[];
  };
  issueDate: Date;
  dueDate: Date;
  returnDate?: Date | null;
  status: TransactionStatus;
  renewalCount: number;
  maxRenewals: number;
  fineTriggerStatus: FineTriggerStatus;
  fineTriggerMarkedAt?: Date | null;
  notes?: string | null;
  isOverdue: boolean;
  overdueDays: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedTransactions = {
  items: TransactionResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};

export type CreateTransactionRecordInput = {
  transactionCode: string;
  memberId: Types.ObjectId;
  bookId: Types.ObjectId;
  issuedByUserId: Types.ObjectId;
  issueDate: Date;
  dueDate: Date;
  status: TransactionStatus;
  renewalCount: number;
  maxRenewals: number;
  notes?: string | null;
  fineTriggerStatus: FineTriggerStatus;
  fineTriggerMarkedAt?: Date | null;
  memberSnapshot: TransactionMemberSnapshot;
  bookSnapshot: TransactionBookSnapshot;
  renewalHistory: RenewalHistoryEntry[];
};
