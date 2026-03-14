import type { Request, Response } from 'express';

import {
  sendCreated,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import { fineService, type FineService } from '../services/fine.service.js';
import type {
  CalculateFineInput,
  CreateFineInput,
  FineListFilters,
  MarkFineAsPaidInput,
} from '../types/fine.types.js';

export class FineController {
  constructor(private readonly service: FineService) {}

  private getFineId(request: Request) {
    return (request.params as { fineId: string }).fineId;
  }

  private getMemberId(request: Request) {
    return (request.params as { memberId: string }).memberId;
  }

  private getTransactionId(request: Request) {
    return (request.params as { transactionId: string }).transactionId;
  }

  private getActorUserId(request: Request) {
    if (!request.authUser) {
      throw new Error('Authenticated user is required for fine routes.');
    }

    return request.authUser.id;
  }

  calculateFine = asyncHandler(async (request: Request, response: Response) => {
    const fineCalculation = await this.service.calculateFine(
      this.getTransactionId(request),
      request.body as CalculateFineInput,
    );

    return sendSuccess(response, fineCalculation, {
      message: 'Fine calculated successfully.',
    });
  });

  createFine = asyncHandler(async (request: Request, response: Response) => {
    const fine = await this.service.createFine(
      this.getTransactionId(request),
      request.body as CreateFineInput,
    );

    return sendCreated(response, fine, {
      message: 'Fine created successfully.',
    });
  });

  getFineById = asyncHandler(async (request: Request, response: Response) => {
    const fine = await this.service.getFineById(this.getFineId(request));

    return sendSuccess(response, fine, {
      message: 'Fine fetched successfully.',
    });
  });

  listFines = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listFines(
      request.query as unknown as FineListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Fines fetched successfully.',
    });
  });

  getMemberFines = asyncHandler(async (request: Request, response: Response) => {
    const query = request.query as unknown as Omit<FineListFilters, 'memberId'>;
    const result = await this.service.getMemberFines(this.getMemberId(request), query);

    return sendSuccess(response, result, {
      message: 'Member fines fetched successfully.',
    });
  });

  markFineAsPaid = asyncHandler(async (request: Request, response: Response) => {
    const fine = await this.service.markFineAsPaid(
      this.getFineId(request),
      request.body as MarkFineAsPaidInput,
      this.getActorUserId(request),
    );

    return sendSuccess(response, fine, {
      message: 'Fine payment recorded successfully.',
    });
  });
}

export const fineController = new FineController(fineService);
