import mongoose, {
  type ClientSession,
  type FilterQuery,
} from 'mongoose';

import { BookModel } from '../../catalog/models/book.model.js';
import type { BookDocument } from '../../catalog/types/catalog.types.js';
import { MemberModel } from '../../member/models/member.model.js';
import type { MemberDocument } from '../../member/types/member.types.js';
import { ReservationModel } from '../models/reservation.model.js';
import type {
  CreateReservationRecordInput,
  Reservation,
  ReservationDocument,
  ReservationListFilters,
} from '../types/reservation.types.js';

export class ReservationRepository {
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

  async findBookById(
    bookId: string,
    session?: ClientSession,
  ): Promise<BookDocument | null> {
    return BookModel.findOne({ _id: bookId, isDeleted: false })
      .session(session ?? null)
      .exec() as Promise<BookDocument | null>;
  }

  async countWaitingReservationsForBook(bookId: string, session?: ClientSession) {
    return ReservationModel.countDocuments({
      bookId,
      status: 'WAITING',
    })
      .session(session ?? null)
      .exec();
  }

  async findActiveReservationByMemberAndBook(
    memberId: string,
    bookId: string,
    session?: ClientSession,
  ) {
    return ReservationModel.findOne({
        memberId,
        bookId,
        status: 'WAITING',
      })
      .session(session ?? null)
      .exec() as Promise<ReservationDocument | null>;
  }

  async createReservation(
    payload: CreateReservationRecordInput,
    session: ClientSession,
  ): Promise<ReservationDocument> {
    const [reservation] = await ReservationModel.create([payload], { session });

    if (!reservation) {
      throw new Error('Reservation record could not be created.');
    }

    return reservation as ReservationDocument;
  }

  async findReservationById(
    reservationId: string,
    session?: ClientSession,
  ): Promise<ReservationDocument | null> {
    return ReservationModel.findById(reservationId)
      .session(session ?? null)
      .exec() as Promise<ReservationDocument | null>;
  }

  async cancelReservation(
    reservationId: string,
    payload: {
      cancelledAt: Date;
      reason?: string;
    },
    session: ClientSession,
  ): Promise<ReservationDocument | null> {
    return ReservationModel.findOneAndUpdate(
      {
        _id: reservationId,
        status: 'WAITING',
      },
      {
        $set: {
          status: 'CANCELLED',
          cancelledAt: payload.cancelledAt,
          cancellationReason: payload.reason ?? null,
        },
      },
      {
        new: true,
        session,
      },
    ).exec();
  }

  async decrementQueuePositions(
    bookId: string,
    queuePosition: number,
    session: ClientSession,
  ) {
    await ReservationModel.updateMany(
      {
        bookId,
        status: 'WAITING',
        queuePosition: { $gt: queuePosition },
      },
      {
        $inc: {
          queuePosition: -1,
        },
      },
      {
        session,
      },
    ).exec();
  }

  async listReservations(
    filters: ReservationListFilters,
  ): Promise<{ items: ReservationDocument[]; totalItems: number }> {
    const query = this.buildListQuery(filters);
    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      ReservationModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      ReservationModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }

  private buildListQuery(filters: ReservationListFilters): FilterQuery<Reservation> {
    const query: FilterQuery<Reservation> = {};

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

export const reservationRepository = new ReservationRepository();
