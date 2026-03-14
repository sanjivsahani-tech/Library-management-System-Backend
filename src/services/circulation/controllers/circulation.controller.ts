import type { Request, Response } from 'express';

import {
  sendCreated,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import {
  circulationService,
  type CirculationService,
} from '../services/circulation.service.js';
import type {
  IssueBookInput,
  OverdueTransactionListFilters,
  RenewBookInput,
  ReturnBookInput,
  TransactionListFilters,
} from '../types/circulation.types.js';

export class CirculationController {
  constructor(private readonly service: CirculationService) {}

  private getTransactionId(request: Request) {
    return (request.params as { transactionId: string }).transactionId;
  }

  private getActorUserId(request: Request) {
    if (!request.authUser) {
      throw new Error('Authenticated user is required for circulation routes.');
    }

    return request.authUser.id;
  }

  issueBook = asyncHandler(async (request: Request, response: Response) => {
    const transaction = await this.service.issueBook(
      request.body as IssueBookInput,
      this.getActorUserId(request),
    );

    return sendCreated(response, transaction, {
      message: 'Book issued successfully.',
    });
  });

  returnBook = asyncHandler(async (request: Request, response: Response) => {
    const transaction = await this.service.returnBook(
      this.getTransactionId(request),
      request.body as ReturnBookInput,
      this.getActorUserId(request),
    );

    return sendSuccess(response, transaction, {
      message: 'Book returned successfully.',
    });
  });

  renewBook = asyncHandler(async (request: Request, response: Response) => {
    const transaction = await this.service.renewBook(
      this.getTransactionId(request),
      request.body as RenewBookInput,
      this.getActorUserId(request),
    );

    return sendSuccess(response, transaction, {
      message: 'Book renewed successfully.',
    });
  });

  getTransactionById = asyncHandler(async (request: Request, response: Response) => {
    const transaction = await this.service.getTransactionById(
      this.getTransactionId(request),
    );

    return sendSuccess(response, transaction, {
      message: 'Transaction fetched successfully.',
    });
  });

  listTransactions = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listTransactions(
      request.query as unknown as TransactionListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Transactions fetched successfully.',
    });
  });

  listOverdueTransactions = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listOverdueTransactions(
      request.query as unknown as OverdueTransactionListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Overdue transactions fetched successfully.',
    });
  });
}

export const circulationController = new CirculationController(circulationService);
