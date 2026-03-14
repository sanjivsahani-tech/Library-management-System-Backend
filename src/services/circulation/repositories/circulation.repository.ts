import mongoose, {
  type ClientSession,
  type FilterQuery,
} from 'mongoose';

import { BookModel } from '../../catalog/models/book.model.js';
import type { BookDocument } from '../../catalog/types/catalog.types.js';
import { MemberModel } from '../../member/models/member.model.js';
import type { MemberDocument } from '../../member/types/member.types.js';
import { TransactionModel } from '../models/transaction.model.js';
import type {
  CreateTransactionRecordInput,
  OverdueTransactionListFilters,
  RenewalHistoryEntry,
  Transaction,
  TransactionDocument,
  TransactionListFilters,
} from '../types/circulation.types.js';

export class CirculationRepository {
  async withTransaction<T>(operation: (session: ClientSession) => Promise<T>): Promise<T> {
    const session = await mongoose.startSession();
    let result: T | null = null;

    try {
      await session.withTransaction(async () => {
        result = await operation(session);
      });

      if (result === null) {
        throw new Error('Database transaction completed without returning a result.');
      }

      return result;
    } finally {
      await session.endSession();
    }
  }

  async findMemberById(
    memberId: string,
    session?: ClientSession,
  ): Promise<MemberDocument | null> {
    return MemberModel.findOne({ _id: memberId, isDeleted: false })
      .session(session ?? null)
      .exec() as Promise<MemberDocument | null>;
  }

  async findActiveMemberById(
    memberId: string,
    session?: ClientSession,
  ): Promise<MemberDocument | null> {
    return MemberModel.findOne({ _id: memberId, isDeleted: false, status: 'ACTIVE' })
      .session(session ?? null)
      .exec() as Promise<MemberDocument | null>;
  }

  async findBookInventoryById(
    bookId: string,
    session?: ClientSession,
  ): Promise<BookDocument | null> {
    return BookModel.findOne({ _id: bookId, isDeleted: false })
      .session(session ?? null)
      .exec() as Promise<BookDocument | null>;
  }

  async decrementAvailableCopies(
    bookId: string,
    session: ClientSession,
  ): Promise<BookDocument | null> {
    return BookModel.findOneAndUpdate(
      {
        _id: bookId,
        isDeleted: false,
        status: 'ACTIVE',
        availableCopies: { $gt: 0 },
      },
      {
        $inc: {
          availableCopies: -1,
        },
      },
      {
        new: true,
        session,
      },
    ).exec() as Promise<BookDocument | null>;
  }

  async incrementAvailableCopies(
    bookId: string,
    session: ClientSession,
  ): Promise<BookDocument | null> {
    return BookModel.findOneAndUpdate(
      {
        _id: bookId,
        isDeleted: false,
      },
      {
        $inc: {
          availableCopies: 1,
        },
      },
      {
        new: true,
        session,
      },
    ).exec() as Promise<BookDocument | null>;
  }

  async createTransaction(
    payload: CreateTransactionRecordInput,
    session: ClientSession,
  ): Promise<TransactionDocument> {
    const [transaction] = await TransactionModel.create([payload], { session });

    if (!transaction) {
      throw new Error('Transaction record could not be created.');
    }

    return transaction as TransactionDocument;
  }

  async findTransactionById(
    transactionId: string,
    session?: ClientSession,
  ): Promise<TransactionDocument | null> {
    return TransactionModel.findById(transactionId)
      .session(session ?? null)
      .exec() as Promise<TransactionDocument | null>;
  }

  async updateTransactionOnReturn(
    transactionId: string,
    payload: {
      returnDate: Date;
      returnedByUserId: mongoose.Types.ObjectId;
      fineTriggerStatus: Transaction['fineTriggerStatus'];
      fineTriggerMarkedAt?: Date | null;
      status: Transaction['status'];
    },
    session: ClientSession,
  ): Promise<TransactionDocument | null> {
    return TransactionModel.findByIdAndUpdate(
      transactionId,
      {
        $set: {
          returnDate: payload.returnDate,
          returnedByUserId: payload.returnedByUserId,
          fineTriggerStatus: payload.fineTriggerStatus,
          fineTriggerMarkedAt: payload.fineTriggerMarkedAt ?? null,
          status: payload.status,
        },
      },
      {
        new: true,
        session,
      },
    ).exec();
  }

  async applyRenewal(
    transactionId: string,
    payload: {
      newDueDate: Date;
      renewedAt: Date;
      renewedByUserId: mongoose.Types.ObjectId;
      renewalHistoryEntry: RenewalHistoryEntry;
    },
    session: ClientSession,
  ): Promise<TransactionDocument | null> {
    return TransactionModel.findByIdAndUpdate(
      transactionId,
      {
        $set: {
          dueDate: payload.newDueDate,
          lastRenewedAt: payload.renewedAt,
          status: 'ISSUED',
        },
        $inc: {
          renewalCount: 1,
        },
        $push: {
          renewalHistory: payload.renewalHistoryEntry,
        },
      },
      {
        new: true,
        session,
      },
    ).exec();
  }

  async markNewOverdues(referenceDate: Date) {
    await TransactionModel.updateMany(
      {
        status: 'ISSUED',
        returnDate: null,
        dueDate: { $lt: referenceDate },
      },
      {
        $set: {
          status: 'OVERDUE',
          fineTriggerStatus: 'PENDING',
          fineTriggerMarkedAt: referenceDate,
        },
      },
    ).exec();
  }

  async markTransactionOverdueIfNeeded(
    transactionId: string,
    referenceDate: Date,
    session?: ClientSession,
  ): Promise<void> {
    await TransactionModel.updateOne(
      {
        _id: transactionId,
        status: 'ISSUED',
        returnDate: null,
        dueDate: { $lt: referenceDate },
      },
      {
        $set: {
          status: 'OVERDUE',
          fineTriggerStatus: 'PENDING',
          fineTriggerMarkedAt: referenceDate,
        },
      },
      {
        ...(session ? { session } : {}),
      },
    ).exec();
  }

  async listTransactions(
    filters: TransactionListFilters,
  ): Promise<{ items: TransactionDocument[]; totalItems: number }> {
    const query = this.buildListQuery(filters);

    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      TransactionModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      TransactionModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }

  async listOverdueTransactions(
    filters: OverdueTransactionListFilters,
  ): Promise<{ items: TransactionDocument[]; totalItems: number }> {
    const query = this.buildListQuery({
      ...filters,
      status: 'OVERDUE',
    });

    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      TransactionModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      TransactionModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }

  private buildListQuery(filters: TransactionListFilters): FilterQuery<Transaction> {
    const query: FilterQuery<Transaction> = {};

    if (filters.memberId) {
      query.memberId = filters.memberId;
    }

    if (filters.bookId) {
      query.bookId = filters.bookId;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    return query;
  }
}

export const circulationRepository = new CirculationRepository();
