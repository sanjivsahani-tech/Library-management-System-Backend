import { Router, type Express } from 'express';

import { env } from '../config/env.js';
import { authRouter } from '../services/auth/routes/auth.routes.js';
import { catalogRouter } from '../services/catalog/routes/catalog.routes.js';
import { circulationRouter } from '../services/circulation/routes/circulation.routes.js';
import { fineRouter } from '../services/fine/routes/fine.routes.js';
import { memberRouter } from '../services/member/routes/member.routes.js';
import { notificationRouter } from '../services/notification/routes/notification.routes.js';
import { reservationRouter } from '../services/reservation/routes/reservation.routes.js';
import { reportRouter } from '../services/report/routes/report.routes.js';
import { sendSuccess } from '../utils/api-response.js';

export function registerBaseRoutes(app: Express) {
  const router = Router();

  router.get('/', (_request, response) => {
    return sendSuccess(
      response,
      {
        name: env.APP_NAME,
        environment: env.NODE_ENV,
        basePath: env.API_PREFIX,
      },
      {
        message: 'Library Management System API base route.',
      },
    );
  });

  router.get('/health', (_request, response) => {
    return sendSuccess(
      response,
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
      },
      {
        message: 'Service health check passed.',
      },
    );
  });

  router.use('/auth', authRouter);
  router.use('/catalog', catalogRouter);
  router.use('/circulation', circulationRouter);
  router.use('/fines', fineRouter);
  router.use('/members', memberRouter);
  router.use('/notifications', notificationRouter);
  router.use('/reservations', reservationRouter);
  router.use('/reports', reportRouter);

  app.use(env.API_PREFIX, router);
}
