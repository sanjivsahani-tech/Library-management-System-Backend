import type { Request, Response } from 'express';

import {
  sendCreated,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import {
  reservationService,
  type ReservationService,
} from '../services/reservation.service.js';
import type {
  CancelReservationInput,
  CreateReservationInput,
  ReservationListFilters,
} from '../types/reservation.types.js';

export class ReservationController {
  constructor(private readonly service: ReservationService) {}

  private getReservationId(request: Request) {
    return (request.params as { reservationId: string }).reservationId;
  }

  reserveBook = asyncHandler(async (request: Request, response: Response) => {
    const reservation = await this.service.reserveBook(
      request.body as CreateReservationInput,
    );

    return sendCreated(response, reservation, {
      message: 'Reservation created successfully.',
    });
  });

  cancelReservation = asyncHandler(async (request: Request, response: Response) => {
    const reservation = await this.service.cancelReservation(
      this.getReservationId(request),
      request.body as CancelReservationInput,
    );

    return sendSuccess(response, reservation, {
      message: 'Reservation cancelled successfully.',
    });
  });

  getReservationById = asyncHandler(async (request: Request, response: Response) => {
    const reservation = await this.service.getReservationById(
      this.getReservationId(request),
    );

    return sendSuccess(response, reservation, {
      message: 'Reservation fetched successfully.',
    });
  });

  listReservations = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listReservations(
      request.query as unknown as ReservationListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Reservations fetched successfully.',
    });
  });
}

export const reservationController = new ReservationController(reservationService);
