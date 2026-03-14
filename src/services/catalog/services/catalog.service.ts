import { AppError } from '../../../shared/errors/app-error.js';
import {
  bookRepository,
  type BookRepository,
} from '../repositories/book.repository.js';
import {
  categoryRepository,
  type CategoryRepository,
} from '../repositories/category.repository.js';
import type {
  BookDocument,
  BookListFilters,
  BookResponse,
  CategoryDocument,
  CategoryListFilters,
  CategoryResponse,
  CreateBookInput,
  CreateCategoryInput,
  PaginatedBooks,
  PaginatedCategories,
  UpdateBookInput,
  UpdateCategoryInput,
} from '../types/catalog.types.js';

export class CatalogService {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly books: BookRepository,
  ) {}

  async createCategory(payload: CreateCategoryInput): Promise<CategoryResponse> {
    const category = await this.categories.create({
      ...payload,
      slug: payload.slug.toLowerCase(),
      status: payload.status ?? 'ACTIVE',
      sortOrder: payload.sortOrder ?? 0,
    });

    return this.toCategoryResponse(category);
  }

  async updateCategory(
    categoryId: string,
    payload: UpdateCategoryInput,
  ): Promise<CategoryResponse> {
    await this.ensureCategoryExists(categoryId);

    const category = await this.categories.updateById(categoryId, {
      ...payload,
      ...(payload.slug ? { slug: payload.slug.toLowerCase() } : {}),
    });

    if (!category) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    return this.toCategoryResponse(category);
  }

  async listCategories(filters: CategoryListFilters): Promise<PaginatedCategories> {
    const { items, totalItems } = await this.categories.list(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((category) => this.toCategoryResponse(category)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  async createBook(payload: CreateBookInput): Promise<BookResponse> {
    const normalizedPayload = this.normalizeBookPayload(payload);
    await this.validateCategoryIds(normalizedPayload.categoryIds ?? []);

    const totalCopies = normalizedPayload.totalCopies;
    const availableCopies = normalizedPayload.availableCopies ?? totalCopies;

    this.assertCopyCounts(totalCopies, availableCopies);

    const book = await this.books.create({
      ...normalizedPayload,
      categoryIds: normalizedPayload.categoryIds ?? [],
      availableCopies,
      status: normalizedPayload.status ?? 'ACTIVE',
    });

    const savedBook = await this.books.findActiveById(book._id.toString());

    if (!savedBook) {
      throw new AppError(500, 'BOOK_CREATION_FAILED', 'Book could not be created.');
    }

    return this.toBookResponse(savedBook);
  }

  async updateBook(bookId: string, payload: UpdateBookInput): Promise<BookResponse> {
    const existingBook = await this.books.findActiveById(bookId);

    if (!existingBook) {
      throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
    }

    const normalizedPayload = this.normalizeBookPayload(payload);

    if (normalizedPayload.categoryIds) {
      await this.validateCategoryIds(normalizedPayload.categoryIds);
    }

    const totalCopies = normalizedPayload.totalCopies ?? existingBook.totalCopies;
    const availableCopies = normalizedPayload.availableCopies ?? existingBook.availableCopies;

    this.assertCopyCounts(totalCopies, availableCopies);

    const updatedBook = await this.books.updateById(bookId, {
      ...normalizedPayload,
      totalCopies,
      availableCopies,
    });

    if (!updatedBook) {
      throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
    }

    return this.toBookResponse(updatedBook);
  }

  async getBookById(bookId: string): Promise<BookResponse> {
    const book = await this.books.findActiveById(bookId);

    if (!book) {
      throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
    }

    return this.toBookResponse(book);
  }

  async listBooks(filters: BookListFilters): Promise<PaginatedBooks> {
    const { items, totalItems } = await this.books.list(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((book) => this.toBookResponse(book)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  async deleteBook(bookId: string): Promise<void> {
    const book = await this.books.findActiveById(bookId);

    if (!book) {
      throw new AppError(404, 'BOOK_NOT_FOUND', 'Book not found.');
    }

    if (book.totalCopies !== book.availableCopies) {
      throw new AppError(
        409,
        'BOOK_HAS_ACTIVE_CIRCULATION',
        'Book cannot be deleted while some copies are unavailable.',
      );
    }

    await this.books.softDelete(bookId);
  }

  private async ensureCategoryExists(categoryId: string) {
    const category = await this.categories.findById(categoryId);

    if (!category || category.isDeleted) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }
  }

  private async validateCategoryIds(categoryIds: string[]) {
    if (categoryIds.length === 0) {
      return;
    }

    const categories = await this.categories.findActiveByIds(categoryIds);

    if (categories.length !== categoryIds.length) {
      throw new AppError(
        400,
        'INVALID_CATEGORY_REFERENCE',
        'One or more category references are invalid or inactive.',
      );
    }
  }

  private assertCopyCounts(totalCopies: number, availableCopies: number) {
    if (totalCopies < 0 || availableCopies < 0) {
      throw new AppError(
        400,
        'INVALID_COPY_COUNTS',
        'Copy counts must be zero or greater.',
      );
    }

    if (availableCopies > totalCopies) {
      throw new AppError(
        400,
        'INVALID_COPY_COUNTS',
        'availableCopies cannot be greater than totalCopies.',
      );
    }
  }

  private normalizeBookPayload<T extends CreateBookInput | UpdateBookInput>(payload: T): T {
    const normalizedAuthors =
      payload.authors?.map((author) => author.trim()).filter(Boolean) ?? undefined;
    const normalizedTags =
      payload.tags?.map((tag) => tag.trim().toLowerCase()).filter(Boolean) ?? undefined;

    return {
      ...payload,
      ...(payload.isbn ? { isbn: payload.isbn.toUpperCase() } : {}),
      ...(normalizedAuthors ? { authors: normalizedAuthors } : {}),
      ...(normalizedTags ? { tags: normalizedTags } : {}),
    };
  }

  private toCategoryResponse(category: CategoryDocument): CategoryResponse {
    return {
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
      description: category.description ?? null,
      status: category.status,
      sortOrder: category.sortOrder,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  private toBookResponse(book: BookDocument): BookResponse {
    const categories = Array.isArray(book.categoryIds)
      ? book.categoryIds.map((category) => {
          const categoryDocument = category as unknown as {
            _id: { toString(): string };
            name?: string;
            slug?: string;
          };

          return {
            id: categoryDocument._id.toString(),
            name: categoryDocument.name ?? '',
            slug: categoryDocument.slug ?? '',
          };
        }).filter((category) => category.name.length > 0 && category.slug.length > 0)
      : [];

    return {
      id: book._id.toString(),
      title: book.title,
      subtitle: book.subtitle ?? null,
      isbn: book.isbn ?? null,
      authors: book.authors,
      categories,
      description: book.description ?? null,
      publisher: book.publisher ?? null,
      publishedYear: book.publishedYear ?? null,
      language: book.language ?? null,
      shelfLocation: book.shelfLocation ?? null,
      tags: book.tags,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      unavailableCopies: Math.max(book.totalCopies - book.availableCopies, 0),
      isAvailable: book.availableCopies > 0,
      status: book.status,
      createdAt: book.createdAt,
      updatedAt: book.updatedAt,
    };
  }
}

export const catalogService = new CatalogService(categoryRepository, bookRepository);
