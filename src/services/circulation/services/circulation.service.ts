import { randomUUID } from 'node:crypto';

import mongoose from 'mongoose';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  circulationRepository,
  type CirculationRepository,
} from '../repositories/circulation.repository.js';
import type {
  IssueBookInput,
  OverdueTransactionListFilters,
  PaginatedTransactions,
  RenewBookInput,
  ReturnBookInput,
  TransactionDocument,
  TransactionListFilters,
  TransactionResponse,
} from '../types/circulation.types.js';

const DEFAULT_LOAN_DAYS = 14;
const DEFAULT_RENEW_DAYS = 7;
const DEFAULT_MAX_RENEWALS = 2;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_IN_MS);
}

export class CirculationService {
  constructor(private readonly repository: CirculationRepository) {}

  async issueBook(payload: IssueBookInput, actorUserId: string): Promise<TransactionResponse> {
    const issueDate = new Date();
    const dueDate = this.resolveIssueDueDate(issueDate, payload);
    const transactionCode = this.generateTransactionCode();
    const issuedByUserId = new mongoose.Types.ObjectId(actorUserId);

    const transaction = await this.repository.withTransaction(async (session) => {
      const member = await this.repository.findMemberById(payload.memberId, session);

      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
      }

      if (member.status !== 'ACTIVE') {
        throw new AppError(
          422,
          'MEMBER_NOT_ACTIVE',
          'Only active members can borrow books.',
        );
      }

      const book = await this.repository.findBookInventoryById(payload.bookId, session);

      if (!book) {
        throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
      }

      if (book.status !== 'ACTIVE') {
        throw new AppError(
          409,
          'BOOK_NOT_AVAILABLE',
          'Only active books can be issued.',
        );
      }

      if (book.availableCopies <= 0) {
        throw new AppError(
          409,
          'BOOK_NOT_AVAILABLE',
          'No available copies remain for this book.',
        );
      }

      const updatedBook = await this.repository.decrementAvailableCopies(payload.bookId, session);

      if (!updatedBook) {
        throw new AppError(
          409,
          'BOOK_NOT_AVAILABLE',
          'The book became unavailable before the transaction completed.',
        );
      }

      return this.repository.createTransaction(
        {
          transactionCode,
          memberId: member._id,
          bookId: book._id,
          issuedByUserId,
          issueDate,
          dueDate,
          status: 'ISSUED',
          renewalCount: 0,
          maxRenewals: payload.maxRenewals ?? DEFAULT_MAX_RENEWALS,
          ...(payload.notes ? { notes: payload.notes } : {}),
          fineTriggerStatus: 'NONE',
          memberSnapshot: {
            memberCode: member.memberCode,
            fullName: `${member.firstName} ${member.lastName}`.trim(),
            email: member.email,
          },
          bookSnapshot: {
            title: book.title,
            isbn: book.isbn ?? null,
            authors: book.authors,
          },
          renewalHistory: [],
        },
        session,
      );
    });

    return this.toResponse(transaction);
  }

  async returnBook(
    transactionId: string,
    payload: ReturnBookInput,
    actorUserId: string,
  ): Promise<TransactionResponse> {
    const requestedReturnDate = payload.returnDate ?? new Date();
    const returnedByUserId = new mongoose.Types.ObjectId(actorUserId);

    const transaction = await this.repository.withTransaction(async (session) => {
      await this.repository.markTransactionOverdueIfNeeded(
        transactionId,
        requestedReturnDate,
        session,
      );

      const existingTransaction = await this.repository.findTransactionById(
        transactionId,
        session,
      );

      if (!existingTransaction) {
        throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
      }

      if (existingTransaction.status === 'RETURNED' || existingTransaction.returnDate) {
        throw new AppError(
          409,
          'TRANSACTION_ALREADY_RETURNED',
          'This transaction has already been returned.',
        );
      }

      const book = await this.repository.findBookInventoryById(
        existingTransaction.bookId.toString(),
        session,
      );

      if (!book) {
        throw new AppError(
          404,
          'BOOK_NOT_FOUND',
          'Linked book record was not found for this transaction.',
        );
      }

      if (book.availableCopies >= book.totalCopies) {
        throw new AppError(
          409,
          'BOOK_INVENTORY_CONFLICT',
          'Book inventory is already at maximum capacity.',
        );
      }

      const isLateReturn = requestedReturnDate.getTime() > existingTransaction.dueDate.getTime();
      const fineTriggerStatus =
        existingTransaction.fineTriggerStatus === 'GENERATED'
          ? 'GENERATED'
          : isLateReturn
            ? 'PENDING'
            : existingTransaction.fineTriggerStatus;

      const updatedTransaction = await this.repository.updateTransactionOnReturn(
        transactionId,
        {
          returnDate: requestedReturnDate,
          returnedByUserId,
          fineTriggerStatus,
          fineTriggerMarkedAt:
            fineTriggerStatus === 'PENDING'
              ? existingTransaction.fineTriggerMarkedAt ?? requestedReturnDate
              : existingTransaction.fineTriggerMarkedAt ?? null,
          status: 'RETURNED',
        },
        session,
      );

      if (!updatedTransaction) {
        throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
      }

      await this.repository.incrementAvailableCopies(
        existingTransaction.bookId.toString(),
        session,
      );

      return updatedTransaction;
    });

    return this.toResponse(transaction);
  }

  async renewBook(
    transactionId: string,
    payload: RenewBookInput,
    actorUserId: string,
  ): Promise<TransactionResponse> {
    const renewedAt = new Date();
    const renewedByUserId = new mongoose.Types.ObjectId(actorUserId);

    const transaction = await this.repository.withTransaction(async (session) => {
      await this.repository.markTransactionOverdueIfNeeded(transactionId, renewedAt, session);

      const existingTransaction = await this.repository.findTransactionById(
        transactionId,
        session,
      );

      if (!existingTransaction) {
        throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
      }

      if (existingTransaction.status === 'RETURNED') {
        throw new AppError(
          409,
          'TRANSACTION_ALREADY_RETURNED',
          'Returned transactions cannot be renewed.',
        );
      }

      if (existingTransaction.status === 'OVERDUE') {
        throw new AppError(
          409,
          'TRANSACTION_OVERDUE',
          'Overdue transactions cannot be renewed.',
        );
      }

      if (existingTransaction.renewalCount >= existingTransaction.maxRenewals) {
        throw new AppError(
          409,
          'MAX_RENEWALS_REACHED',
          'This transaction has reached its maximum renewal limit.',
        );
      }

      const newDueDate = this.resolveRenewDueDate(existingTransaction.dueDate, payload);

      if (newDueDate.getTime() <= existingTransaction.dueDate.getTime()) {
        throw new AppError(
          400,
          'INVALID_RENEWAL_DUE_DATE',
          'Renewed due date must be later than the current due date.',
        );
      }

      const updatedTransaction = await this.repository.applyRenewal(
        transactionId,
        {
          newDueDate,
          renewedAt,
          renewedByUserId,
          renewalHistoryEntry: {
            renewedAt,
            previousDueDate: existingTransaction.dueDate,
            newDueDate,
            renewedByUserId,
          },
        },
        session,
      );

      if (!updatedTransaction) {
        throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
      }

      return updatedTransaction;
    });

    return this.toResponse(transaction);
  }

  async getTransactionById(transactionId: string): Promise<TransactionResponse> {
    await this.repository.markTransactionOverdueIfNeeded(transactionId, new Date());

    const transaction = await this.repository.findTransactionById(transactionId);

    if (!transaction) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
    }

    return this.toResponse(transaction);
  }

  async listTransactions(
    filters: TransactionListFilters,
  ): Promise<PaginatedTransactions> {
    await this.repository.markNewOverdues(new Date());

    const { items, totalItems } = await this.repository.listTransactions(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((transaction) => this.toResponse(transaction)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  async listOverdueTransactions(
    filters: OverdueTransactionListFilters,
  ): Promise<PaginatedTransactions> {
    await this.repository.markNewOverdues(new Date());

    const { items, totalItems } = await this.repository.listOverdueTransactions(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((transaction) => this.toResponse(transaction)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  private resolveIssueDueDate(issueDate: Date, payload: IssueBookInput) {
    if (payload.dueDate) {
      if (payload.dueDate.getTime() <= issueDate.getTime()) {
        throw new AppError(
          400,
          'INVALID_DUE_DATE',
          'Issue due date must be later than the issue date.',
        );
      }

      return payload.dueDate;
    }

    return addDays(issueDate, payload.loanDays ?? DEFAULT_LOAN_DAYS);
  }

  private resolveRenewDueDate(currentDueDate: Date, payload: RenewBookInput) {
    if (payload.dueDate) {
      return payload.dueDate;
    }

    return addDays(currentDueDate, payload.extendDays ?? DEFAULT_RENEW_DAYS);
  }

  private toResponse(transaction: TransactionDocument): TransactionResponse {
    const now = new Date();
    const isOverdue = transaction.status === 'OVERDUE';
    const overdueDays = isOverdue
      ? Math.max(1, Math.ceil((now.getTime() - transaction.dueDate.getTime()) / DAY_IN_MS))
      : 0;

    return {
      id: transaction._id.toString(),
      transactionCode: transaction.transactionCode,
      member: {
        id: transaction.memberId.toString(),
        memberCode: transaction.memberSnapshot.memberCode,
        fullName: transaction.memberSnapshot.fullName,
        email: transaction.memberSnapshot.email,
      },
      book: {
        id: transaction.bookId.toString(),
        title: transaction.bookSnapshot.title,
        isbn: transaction.bookSnapshot.isbn ?? null,
        authors: transaction.bookSnapshot.authors,
      },
      issueDate: transaction.issueDate,
      dueDate: transaction.dueDate,
      returnDate: transaction.returnDate ?? null,
      status: transaction.status,
      renewalCount: transaction.renewalCount,
      maxRenewals: transaction.maxRenewals,
      fineTriggerStatus: transaction.fineTriggerStatus,
      fineTriggerMarkedAt: transaction.fineTriggerMarkedAt ?? null,
      notes: transaction.notes ?? null,
      isOverdue,
      overdueDays,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
    };
  }

  private generateTransactionCode() {
    return `TXN-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
}

export const circulationService = new CirculationService(circulationRepository);
