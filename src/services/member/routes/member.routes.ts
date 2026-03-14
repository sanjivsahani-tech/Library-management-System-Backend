import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { memberController } from '../controllers/member.controller.js';
import {
  createMemberBodySchema,
  listMembersQuerySchema,
  memberIdParamsSchema,
  updateMemberBodySchema,
  updateMemberStatusBodySchema,
} from '../validations/member.validation.js';

export const memberRouter = Router();

memberRouter.use(authenticate, authorizeRoles('ADMIN', 'LIBRARIAN'));

memberRouter.get(
  '/',
  validateRequest({ query: listMembersQuerySchema }),
  memberController.listMembers,
);

memberRouter.post(
  '/',
  validateRequest({ body: createMemberBodySchema }),
  memberController.createMember,
);

memberRouter.get(
  '/:memberId',
  validateRequest({ params: memberIdParamsSchema }),
  memberController.getMemberById,
);

memberRouter.patch(
  '/:memberId',
  validateRequest({
    params: memberIdParamsSchema,
    body: updateMemberBodySchema,
  }),
  memberController.updateMember,
);

memberRouter.patch(
  '/:memberId/status',
  validateRequest({
    params: memberIdParamsSchema,
    body: updateMemberStatusBodySchema,
  }),
  memberController.updateMemberStatus,
);

memberRouter.delete(
  '/:memberId',
  validateRequest({ params: memberIdParamsSchema }),
  memberController.deleteMember,
);
