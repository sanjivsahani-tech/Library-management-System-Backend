import { Router } from 'express';

import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { reportController } from '../controllers/report.controller.js';

export const reportRouter = Router();

reportRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

reportRouter.get('/dashboard', reportController.getDashboardStats);
reportRouter.get('/summary', reportController.getSystemSummary);
reportRouter.get('/summary/circulation', reportController.getCirculationSummary);
reportRouter.get('/summary/fines', reportController.getFineSummary);
