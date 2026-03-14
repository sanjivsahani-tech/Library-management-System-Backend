import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { fineController } from '../controllers/fine.controller.js';
import {
  calculateFineBodySchema,
  createFineBodySchema,
  fineIdParamsSchema,
  listFinesQuerySchema,
  markFineAsPaidBodySchema,
  memberIdParamsSchema,
  transactionIdParamsSchema,
} from '../validations/fine.validation.js';

export const fineRouter = Router();

fineRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

fineRouter.get(
  '/',
  validateRequest({ query: listFinesQuerySchema }),
  fineController.listFines,
);

fineRouter.get(
  '/members/:memberId',
  validateRequest({
    params: memberIdParamsSchema,
    query: listFinesQuerySchema.omit({ memberId: true }),
  }),
  fineController.getMemberFines,
);

fineRouter.post(
  '/transactions/:transactionId/calculate',
  validateRequest({
    params: transactionIdParamsSchema,
    body: calculateFineBodySchema,
  }),
  fineController.calculateFine,
);

fineRouter.post(
  '/transactions/:transactionId',
  validateRequest({
    params: transactionIdParamsSchema,
    body: createFineBodySchema,
  }),
  fineController.createFine,
);

fineRouter.get(
  '/:fineId',
  validateRequest({ params: fineIdParamsSchema }),
  fineController.getFineById,
);

fineRouter.patch(
  '/:fineId/pay',
  validateRequest({
    params: fineIdParamsSchema,
    body: markFineAsPaidBodySchema,
  }),
  fineController.markFineAsPaid,
);
