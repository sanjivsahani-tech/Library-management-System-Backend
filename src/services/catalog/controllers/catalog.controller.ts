import type { Request, Response } from 'express';

import {
  sendCreated,
  sendNoContent,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import { catalogService, type CatalogService } from '../services/catalog.service.js';
import type {
  BookListFilters,
  CategoryListFilters,
  CreateBookInput,
  CreateCategoryInput,
  UpdateBookInput,
  UpdateCategoryInput,
} from '../types/catalog.types.js';

export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  private getBookId(request: Request) {
    return (request.params as { bookId: string }).bookId;
  }

  private getCategoryId(request: Request) {
    return (request.params as { categoryId: string }).categoryId;
  }

  createCategory = asyncHandler(async (request: Request, response: Response) => {
    const category = await this.service.createCategory(
      request.body as CreateCategoryInput,
    );

    return sendCreated(response, category, {
      message: 'Category created successfully.',
    });
  });

  updateCategory = asyncHandler(async (request: Request, response: Response) => {
    const category = await this.service.updateCategory(
      this.getCategoryId(request),
      request.body as UpdateCategoryInput,
    );

    return sendSuccess(response, category, {
      message: 'Category updated successfully.',
    });
  });

  listCategories = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listCategories(
      request.query as unknown as CategoryListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Categories fetched successfully.',
    });
  });

  createBook = asyncHandler(async (request: Request, response: Response) => {
    const book = await this.service.createBook(request.body as CreateBookInput);

    return sendCreated(response, book, {
      message: 'Book created successfully.',
    });
  });

  updateBook = asyncHandler(async (request: Request, response: Response) => {
    const book = await this.service.updateBook(
      this.getBookId(request),
      request.body as UpdateBookInput,
    );

    return sendSuccess(response, book, {
      message: 'Book updated successfully.',
    });
  });

  getBookById = asyncHandler(async (request: Request, response: Response) => {
    const book = await this.service.getBookById(this.getBookId(request));

    return sendSuccess(response, book, {
      message: 'Book fetched successfully.',
    });
  });

  listBooks = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listBooks(
      request.query as unknown as BookListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Books fetched successfully.',
    });
  });

  deleteBook = asyncHandler(async (request: Request, response: Response) => {
    await this.service.deleteBook(this.getBookId(request));

    return sendNoContent(response);
  });
}

export const catalogController = new CatalogController(catalogService);
