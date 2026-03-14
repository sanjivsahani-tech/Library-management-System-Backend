import type { FilterQuery } from 'mongoose';

import { BookModel } from '../models/book.model.js';
import type {
  Book,
  BookDocument,
  BookListFilters,
  CreateBookInput,
  UpdateBookInput,
} from '../types/catalog.types.js';

export class BookRepository {
  async create(payload: CreateBookInput): Promise<BookDocument> {
    return BookModel.create(payload);
  }

  async findById(bookId: string): Promise<BookDocument | null> {
    return BookModel.findById(bookId).populate('categoryIds').exec();
  }

  async findActiveById(bookId: string): Promise<BookDocument | null> {
    return BookModel.findOne({ _id: bookId, isDeleted: false })
      .populate('categoryIds')
      .exec();
  }

  async updateById(bookId: string, payload: UpdateBookInput): Promise<BookDocument | null> {
    return BookModel.findOneAndUpdate(
      { _id: bookId, isDeleted: false },
      payload,
      {
        new: true,
        runValidators: true,
      },
    )
      .populate('categoryIds')
      .exec();
  }

  async softDelete(bookId: string): Promise<BookDocument | null> {
    return BookModel.findOneAndUpdate(
      { _id: bookId, isDeleted: false },
      {
        isDeleted: true,
        deletedAt: new Date(),
        status: 'ARCHIVED',
      },
      {
        new: true,
      },
    )
      .populate('categoryIds')
      .exec();
  }

  async list(
    filters: BookListFilters,
  ): Promise<{ items: BookDocument[]; totalItems: number }> {
    const query: FilterQuery<Book> = {
      isDeleted: false,
    };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.categoryId) {
      query.categoryIds = filters.categoryId;
    }

    if (filters.author) {
      query.authors = new RegExp(filters.author.trim(), 'i');
    }

    if (filters.availability === 'available') {
      query.availableCopies = { $gt: 0 };
    }

    if (filters.availability === 'unavailable') {
      query.availableCopies = { $lte: 0 };
    }

    if (filters.search) {
      const expression = new RegExp(filters.search.trim(), 'i');
      query.$or = [
        { title: expression },
        { subtitle: expression },
        { isbn: expression },
        { authors: expression },
        { publisher: expression },
        { tags: expression },
      ];
    }

    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      BookModel.find(query)
        .populate('categoryIds')
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      BookModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }
}

export const bookRepository = new BookRepository();
