import { Router } from 'express';

import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { notificationController } from '../controllers/notification.controller.js';

export const notificationRouter = Router();

notificationRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

notificationRouter.get('/', notificationController.listNotifications);
notificationRouter.post('/', notificationController.createNotification);
notificationRouter.get('/:notificationId', notificationController.getNotificationById);
