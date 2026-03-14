import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';
import { authorizeRoles } from '../../auth/middleware/role.middleware.js';
import { catalogController } from '../controllers/catalog.controller.js';
import {
  bookIdParamsSchema,
  categoryIdParamsSchema,
  createBookBodySchema,
  createCategoryBodySchema,
  listBooksQuerySchema,
  listCategoriesQuerySchema,
  updateBookBodySchema,
  updateCategoryBodySchema,
} from '../validations/catalog.validation.js';

export const catalogRouter = Router();

catalogRouter.use(authenticate);

catalogRouter.get(
  '/categories',
  validateRequest({ query: listCategoriesQuerySchema }),
  catalogController.listCategories,
);

catalogRouter.post(
  '/categories',
  authorizeRoles('ADMIN', 'LIBRARIAN'),
  validateRequest({ body: createCategoryBodySchema }),
  catalogController.createCategory,
);

catalogRouter.patch(
  '/categories/:categoryId',
  authorizeRoles('ADMIN', 'LIBRARIAN'),
  validateRequest({
    params: categoryIdParamsSchema,
    body: updateCategoryBodySchema,
  }),
  catalogController.updateCategory,
);

catalogRouter.get(
  '/books',
  validateRequest({ query: listBooksQuerySchema }),
  catalogController.listBooks,
);

catalogRouter.post(
  '/books',
  authorizeRoles('ADMIN', 'LIBRARIAN'),
  validateRequest({ body: createBookBodySchema }),
  catalogController.createBook,
);

catalogRouter.get(
  '/books/:bookId',
  validateRequest({ params: bookIdParamsSchema }),
  catalogController.getBookById,
);

catalogRouter.patch(
  '/books/:bookId',
  authorizeRoles('ADMIN', 'LIBRARIAN'),
  validateRequest({
    params: bookIdParamsSchema,
    body: updateBookBodySchema,
  }),
  catalogController.updateBook,
);

catalogRouter.delete(
  '/books/:bookId',
  authorizeRoles('ADMIN', 'LIBRARIAN'),
  validateRequest({ params: bookIdParamsSchema }),
  catalogController.deleteBook,
);
