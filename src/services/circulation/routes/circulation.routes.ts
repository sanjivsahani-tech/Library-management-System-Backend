import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { circulationController } from '../controllers/circulation.controller.js';
import {
  issueBookBodySchema,
  listOverdueTransactionsQuerySchema,
  listTransactionsQuerySchema,
  renewBookBodySchema,
  returnBookBodySchema,
  transactionIdParamsSchema,
} from '../validations/circulation.validation.js';

export const circulationRouter = Router();

circulationRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

circulationRouter.get(
  '/transactions',
  validateRequest({ query: listTransactionsQuerySchema }),
  circulationController.listTransactions,
);

circulationRouter.get(
  '/transactions/overdue',
  validateRequest({ query: listOverdueTransactionsQuerySchema }),
  circulationController.listOverdueTransactions,
);

circulationRouter.post(
  '/transactions',
  validateRequest({ body: issueBookBodySchema }),
  circulationController.issueBook,
);

circulationRouter.get(
  '/transactions/:transactionId',
  validateRequest({ params: transactionIdParamsSchema }),
  circulationController.getTransactionById,
);

circulationRouter.post(
  '/transactions/:transactionId/return',
  validateRequest({
    params: transactionIdParamsSchema,
    body: returnBookBodySchema,
  }),
  circulationController.returnBook,
);

circulationRouter.post(
  '/transactions/:transactionId/renew',
  validateRequest({
    params: transactionIdParamsSchema,
    body: renewBookBodySchema,
  }),
  circulationController.renewBook,
);
