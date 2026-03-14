import { randomUUID } from 'node:crypto';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  reservationRepository,
  type ReservationRepository,
} from '../repositories/reservation.repository.js';
import type {
  CancelReservationInput,
  CreateReservationInput,
  PaginatedReservations,
  ReservationDocument,
  ReservationListFilters,
  ReservationResponse,
} from '../types/reservation.types.js';

const ALLOW_RESERVATION_WHEN_AVAILABLE = false;

export class ReservationService {
  constructor(private readonly repository: ReservationRepository) {}

  async reserveBook(payload: CreateReservationInput): Promise<ReservationResponse> {
    const reservation = await this.repository.withTransaction(async (session) => {
      const member = await this.repository.findMemberById(payload.memberId, session);

      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
      }

      if (member.status !== 'ACTIVE') {
        throw new AppError(
          422,
          'MEMBER_NOT_ACTIVE',
          'Only active members can reserve books.',
        );
      }

      const book = await this.repository.findBookById(payload.bookId, session);

      if (!book) {
        throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
      }

      if (book.status !== 'ACTIVE') {
        throw new AppError(
          409,
          'BOOK_NOT_RESERVABLE',
          'Only active books can be reserved.',
        );
      }

      if (!ALLOW_RESERVATION_WHEN_AVAILABLE && book.availableCopies > 0) {
        throw new AppError(
          409,
          'BOOK_CURRENTLY_AVAILABLE',
          'Reservations are only allowed when no copies are currently available.',
        );
      }

      const existingReservation =
        await this.repository.findActiveReservationByMemberAndBook(
          payload.memberId,
          payload.bookId,
          session,
        );

      if (existingReservation) {
        throw new AppError(
          409,
          'RESERVATION_ALREADY_EXISTS',
          'This member already has an active reservation for the selected book.',
        );
      }

      const queuePosition =
        (await this.repository.countWaitingReservationsForBook(payload.bookId, session)) + 1;

      return this.repository.createReservation(
        {
          reservationCode: this.generateReservationCode(),
          memberId: member._id,
          bookId: book._id,
          status: 'WAITING',
          queuePosition,
          requestedAt: new Date(),
          ...(payload.notes ? { notes: payload.notes } : {}),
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
        },
        session,
      );
    });

    return this.toResponse(reservation);
  }

  async cancelReservation(
    reservationId: string,
    payload: CancelReservationInput,
  ): Promise<ReservationResponse> {
    const reservation = await this.repository.withTransaction(async (session) => {
      const existingReservation = await this.repository.findReservationById(
        reservationId,
        session,
      );

      if (!existingReservation) {
        throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
      }

      if (existingReservation.status !== 'WAITING') {
        throw new AppError(
          409,
          'RESERVATION_NOT_CANCELLABLE',
          'Only waiting reservations can be cancelled.',
        );
      }

      const cancelledReservation = await this.repository.cancelReservation(
        reservationId,
        {
          cancelledAt: new Date(),
          ...(payload.reason ? { reason: payload.reason } : {}),
        },
        session,
      );

      if (!cancelledReservation) {
        throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
      }

      await this.repository.decrementQueuePositions(
        existingReservation.bookId.toString(),
        existingReservation.queuePosition,
        session,
      );

      return cancelledReservation;
    });

    return this.toResponse(reservation);
  }

  async getReservationById(reservationId: string): Promise<ReservationResponse> {
    const reservation = await this.repository.findReservationById(reservationId);

    if (!reservation) {
      throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
    }

    return this.toResponse(reservation);
  }

  async listReservations(
    filters: ReservationListFilters,
  ): Promise<PaginatedReservations> {
    const { items, totalItems } = await this.repository.listReservations(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((reservation) => this.toResponse(reservation)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  private toResponse(reservation: ReservationDocument): ReservationResponse {
    return {
      id: reservation._id.toString(),
      reservationCode: reservation.reservationCode,
      member: {
        id: reservation.memberId.toString(),
        memberCode: reservation.memberSnapshot.memberCode,
        fullName: reservation.memberSnapshot.fullName,
        email: reservation.memberSnapshot.email,
      },
      book: {
        id: reservation.bookId.toString(),
        title: reservation.bookSnapshot.title,
        isbn: reservation.bookSnapshot.isbn ?? null,
        authors: reservation.bookSnapshot.authors,
      },
      status: reservation.status,
      queuePosition: reservation.queuePosition,
      requestedAt: reservation.requestedAt,
      cancelledAt: reservation.cancelledAt ?? null,
      cancellationReason: reservation.cancellationReason ?? null,
      fulfilledAt: reservation.fulfilledAt ?? null,
      notes: reservation.notes ?? null,
      isActive: reservation.status === 'WAITING',
      createdAt: reservation.createdAt,
      updatedAt: reservation.updatedAt,
    };
  }

  private generateReservationCode() {
    return `RSV-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
}

export const reservationService = new ReservationService(reservationRepository);
