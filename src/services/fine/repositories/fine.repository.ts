import mongoose, {
  type ClientSession,
  type FilterQuery,
} from 'mongoose';

import { TransactionModel } from '../../circulation/models/transaction.model.js';
import type { TransactionDocument } from '../../circulation/types/circulation.types.js';
import { FineModel } from '../models/fine.model.js';
import type {
  CreateFineRecordInput,
  Fine,
  FineDocument,
  FineListFilters,
  FinePaymentEntry,
} from '../types/fine.types.js';

export class FineRepository {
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

  async findTransactionById(
    transactionId: string,
    session?: ClientSession,
  ): Promise<TransactionDocument | null> {
    return TransactionModel.findById(transactionId)
      .session(session ?? null)
      .exec() as Promise<TransactionDocument | null>;
  }

  async markFineGenerated(
    transactionId: string,
    referenceDate: Date,
    session: ClientSession,
  ): Promise<void> {
    await TransactionModel.updateOne(
      { _id: transactionId },
      {
        $set: {
          fineTriggerStatus: 'GENERATED',
          fineTriggerMarkedAt: referenceDate,
        },
      },
      {
        session,
      },
    ).exec();
  }

  async findFineById(fineId: string, session?: ClientSession): Promise<FineDocument | null> {
    return FineModel.findById(fineId)
      .session(session ?? null)
      .exec() as Promise<FineDocument | null>;
  }

  async findFineByTransactionId(
    transactionId: string,
    session?: ClientSession,
  ): Promise<FineDocument | null> {
    return FineModel.findOne({ transactionId })
      .session(session ?? null)
      .exec() as Promise<FineDocument | null>;
  }

  async createFine(
    payload: CreateFineRecordInput,
    session: ClientSession,
  ): Promise<FineDocument> {
    const [fine] = await FineModel.create([payload], { session });

    if (!fine) {
      throw new Error('Fine record could not be created.');
    }

    return fine as FineDocument;
  }

  async applyPayment(
    fineId: string,
    payload: {
      amountPaid: number;
      outstandingAmount: number;
      status: Fine['status'];
      paidAt?: Date | null;
      payment: FinePaymentEntry;
    },
    session: ClientSession,
  ): Promise<FineDocument | null> {
    return FineModel.findByIdAndUpdate(
      fineId,
      {
        $set: {
          amountPaid: payload.amountPaid,
          outstandingAmount: payload.outstandingAmount,
          status: payload.status,
          paidAt: payload.paidAt ?? null,
        },
        $push: {
          payments: payload.payment,
        },
      },
      {
        new: true,
        session,
      },
    ).exec();
  }

  async listFines(
    filters: FineListFilters,
  ): Promise<{ items: FineDocument[]; totalItems: number }> {
    const query = this.buildListQuery(filters);
    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      FineModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      FineModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }

  private buildListQuery(filters: FineListFilters): FilterQuery<Fine> {
    const query: FilterQuery<Fine> = {};

    if (filters.memberId) {
      query.memberId = filters.memberId;
    }

    if (filters.transactionId) {
      query.transactionId = filters.transactionId;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    return query;
  }
}

export const fineRepository = new FineRepository();
