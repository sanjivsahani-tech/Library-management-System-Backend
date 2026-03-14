import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { reservationController } from '../controllers/reservation.controller.js';
import {
  cancelReservationBodySchema,
  createReservationBodySchema,
  listReservationsQuerySchema,
  reservationIdParamsSchema,
} from '../validations/reservation.validation.js';

export const reservationRouter = Router();

reservationRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

reservationRouter.get(
  '/',
  validateRequest({ query: listReservationsQuerySchema }),
  reservationController.listReservations,
);

reservationRouter.post(
  '/',
  validateRequest({ body: createReservationBodySchema }),
  reservationController.reserveBook,
);

reservationRouter.get(
  '/:reservationId',
  validateRequest({ params: reservationIdParamsSchema }),
  reservationController.getReservationById,
);

reservationRouter.post(
  '/:reservationId/cancel',
  validateRequest({
    params: reservationIdParamsSchema,
    body: cancelReservationBodySchema,
  }),
  reservationController.cancelReservation,
);
