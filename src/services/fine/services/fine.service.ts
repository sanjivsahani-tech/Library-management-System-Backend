import { randomUUID } from 'node:crypto';

import { Types } from 'mongoose';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  fineRepository,
  type FineRepository,
} from '../repositories/fine.repository.js';
import type {
  CalculateFineInput,
  CreateFineInput,
  FineCalculationResponse,
  FineDocument,
  FineListFilters,
  FineResponse,
  MarkFineAsPaidInput,
  PaginatedFines,
} from '../types/fine.types.js';

const DEFAULT_FINE_RATE_PER_DAY = 5;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class FineService {
  constructor(private readonly repository: FineRepository) {}

  async calculateFine(
    transactionId: string,
    payload: CalculateFineInput,
  ): Promise<FineCalculationResponse> {
    const referenceDate = payload.referenceDate ?? new Date();

    await this.repository.markTransactionOverdueIfNeeded(transactionId, referenceDate);

    const transaction = await this.repository.findTransactionById(transactionId);

    if (!transaction) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
    }

    const calculation = this.buildCalculation(
      transaction,
      payload.ratePerDay ?? DEFAULT_FINE_RATE_PER_DAY,
      referenceDate,
    );

    return {
      transactionId: transaction._id.toString(),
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
      },
      dueDate: transaction.dueDate,
      effectiveDate: calculation.effectiveDate,
      overdueDays: calculation.overdueDays,
      ratePerDay: calculation.ratePerDay,
      amount: calculation.amount,
      canGenerateFine: calculation.overdueDays > 0,
    };
  }

  async createFine(
    transactionId: string,
    payload: CreateFineInput,
  ): Promise<FineResponse> {
    const calculatedAt = new Date();

    const fine = await this.repository.withTransaction(async (session) => {
      await this.repository.markTransactionOverdueIfNeeded(
        transactionId,
        calculatedAt,
        session,
      );

      const transaction = await this.repository.findTransactionById(transactionId, session);

      if (!transaction) {
        throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found.');
      }

      const existingFine = await this.repository.findFineByTransactionId(transactionId, session);

      if (existingFine) {
        throw new AppError(
          409,
          'FINE_ALREADY_EXISTS',
          'A fine has already been created for this transaction.',
        );
      }

      const calculation = this.buildCalculation(
        transaction,
        payload.ratePerDay ?? DEFAULT_FINE_RATE_PER_DAY,
        calculatedAt,
      );

      if (calculation.overdueDays <= 0 || calculation.amount <= 0) {
        throw new AppError(
          422,
          'FINE_NOT_APPLICABLE',
          'This transaction is not overdue and does not require a fine.',
        );
      }

      const createdFine = await this.repository.createFine(
        {
          fineCode: this.generateFineCode(),
          memberId: transaction.memberId,
          transactionId: transaction._id,
          status: 'UNPAID',
          overdueDays: calculation.overdueDays,
          ratePerDay: calculation.ratePerDay,
          amount: calculation.amount,
          amountPaid: 0,
          outstandingAmount: calculation.amount,
          calculatedAt,
          ...(payload.notes ? { notes: payload.notes } : {}),
          memberSnapshot: {
            memberCode: transaction.memberSnapshot.memberCode,
            fullName: transaction.memberSnapshot.fullName,
            email: transaction.memberSnapshot.email,
          },
          transactionSnapshot: {
            transactionCode: transaction.transactionCode,
            bookTitle: transaction.bookSnapshot.title,
            dueDate: transaction.dueDate,
            returnDate: transaction.returnDate ?? null,
          },
          payments: [],
        },
        session,
      );

      await this.repository.markFineGenerated(transactionId, calculatedAt, session);

      return createdFine;
    });

    return this.toResponse(fine);
  }

  async getFineById(fineId: string): Promise<FineResponse> {
    const fine = await this.repository.findFineById(fineId);

    if (!fine) {
      throw new AppError(404, 'FINE_NOT_FOUND', 'Fine not found.');
    }

    return this.toResponse(fine);
  }

  async listFines(filters: FineListFilters): Promise<PaginatedFines> {
    const { items, totalItems } = await this.repository.listFines(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((fine) => this.toResponse(fine)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  async getMemberFines(
    memberId: string,
    filters: Omit<FineListFilters, 'memberId'>,
  ): Promise<PaginatedFines> {
    return this.listFines({
      ...filters,
      memberId,
    });
  }

  async markFineAsPaid(
    fineId: string,
    payload: MarkFineAsPaidInput,
    actorUserId: string,
  ): Promise<FineResponse> {
    const paymentDate = payload.paidAt ?? new Date();
    const receivedByUserId = new Types.ObjectId(actorUserId);

    const fine = await this.repository.withTransaction(async (session) => {
      const existingFine = await this.repository.findFineById(fineId, session);

      if (!existingFine) {
        throw new AppError(404, 'FINE_NOT_FOUND', 'Fine not found.');
      }

      if (existingFine.status === 'PAID' || existingFine.outstandingAmount <= 0) {
        throw new AppError(
          409,
          'FINE_ALREADY_PAID',
          'This fine has already been fully paid.',
        );
      }

      if (payload.amount > existingFine.outstandingAmount) {
        throw new AppError(
          400,
          'PAYMENT_EXCEEDS_OUTSTANDING',
          'Payment amount cannot exceed the outstanding fine amount.',
        );
      }

      const amountPaid = this.toCurrencyNumber(existingFine.amountPaid + payload.amount);
      const outstandingAmount = this.toCurrencyNumber(
        Math.max(existingFine.amount - amountPaid, 0),
      );
      const status = outstandingAmount === 0 ? 'PAID' : 'PARTIALLY_PAID';

      const updatedFine = await this.repository.applyPayment(
        fineId,
        {
          amountPaid,
          outstandingAmount,
          status,
          paidAt: status === 'PAID' ? paymentDate : existingFine.paidAt ?? null,
          payment: {
            amount: payload.amount,
            paidAt: paymentDate,
            paymentMethod: payload.paymentMethod,
            ...(payload.reference ? { reference: payload.reference } : {}),
            ...(payload.notes ? { notes: payload.notes } : {}),
            receivedByUserId,
          },
        },
        session,
      );

      if (!updatedFine) {
        throw new AppError(404, 'FINE_NOT_FOUND', 'Fine not found.');
      }

      return updatedFine;
    });

    return this.toResponse(fine);
  }

  private buildCalculation(
    transaction: {
      _id: { toString(): string };
      memberId: { toString(): string };
      bookId: { toString(): string };
      transactionCode: string;
      dueDate: Date;
      returnDate?: Date | null;
      memberSnapshot: {
        memberCode: string;
        fullName: string;
        email: string;
      };
      bookSnapshot: {
        title: string;
      };
    },
    ratePerDay: number,
    referenceDate: Date,
  ) {
    const effectiveDate = transaction.returnDate ?? referenceDate;
    const rawDiff = effectiveDate.getTime() - transaction.dueDate.getTime();
    const overdueDays = rawDiff > 0 ? Math.ceil(rawDiff / DAY_IN_MS) : 0;
    const normalizedRate = this.toCurrencyNumber(ratePerDay);
    const amount = this.toCurrencyNumber(overdueDays * normalizedRate);

    return {
      effectiveDate,
      overdueDays,
      ratePerDay: normalizedRate,
      amount,
    };
  }

  private toResponse(fine: FineDocument): FineResponse {
    return {
      id: fine._id.toString(),
      fineCode: fine.fineCode,
      member: {
        id: fine.memberId.toString(),
        memberCode: fine.memberSnapshot.memberCode,
        fullName: fine.memberSnapshot.fullName,
        email: fine.memberSnapshot.email,
      },
      transaction: {
        id: fine.transactionId.toString(),
        transactionCode: fine.transactionSnapshot.transactionCode,
        bookTitle: fine.transactionSnapshot.bookTitle,
        dueDate: fine.transactionSnapshot.dueDate,
        returnDate: fine.transactionSnapshot.returnDate ?? null,
      },
      status: fine.status,
      overdueDays: fine.overdueDays,
      ratePerDay: fine.ratePerDay,
      amount: fine.amount,
      amountPaid: fine.amountPaid,
      outstandingAmount: fine.outstandingAmount,
      calculatedAt: fine.calculatedAt,
      paidAt: fine.paidAt ?? null,
      notes: fine.notes ?? null,
      payments: fine.payments.map((payment) => ({
        amount: payment.amount,
        paidAt: payment.paidAt,
        paymentMethod: payment.paymentMethod,
        reference: payment.reference ?? null,
        notes: payment.notes ?? null,
        receivedByUserId: payment.receivedByUserId.toString(),
      })),
      createdAt: fine.createdAt,
      updatedAt: fine.updatedAt,
    };
  }

  private toCurrencyNumber(value: number) {
    return Number(value.toFixed(2));
  }

  private generateFineCode() {
    return `FINE-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
}

export const fineService = new FineService(fineRepository);
