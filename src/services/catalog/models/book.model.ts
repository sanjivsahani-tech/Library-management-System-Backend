import { Schema, model } from 'mongoose';

import {
  BOOK_STATUSES,
  type Book,
} from '../types/catalog.types.js';

const bookSchema = new Schema<Book>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    subtitle: {
      type: String,
      trim: true,
      default: null,
      maxlength: 180,
    },
    isbn: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
      maxlength: 32,
    },
    authors: {
      type: [String],
      required: true,
      validate: {
        validator(value: string[]) {
          return Array.isArray(value) && value.length > 0;
        },
        message: 'At least one author is required.',
      },
    },
    categoryIds: {
      type: [Schema.Types.ObjectId],
      ref: 'Category',
      default: [],
    },
    description: {
      type: String,
      trim: true,
      default: null,
      maxlength: 2000,
    },
    publisher: {
      type: String,
      trim: true,
      default: null,
      maxlength: 120,
    },
    publishedYear: {
      type: Number,
      default: null,
      min: 1000,
      max: 9999,
    },
    language: {
      type: String,
      trim: true,
      default: null,
      maxlength: 40,
    },
    shelfLocation: {
      type: String,
      trim: true,
      default: null,
      maxlength: 60,
    },
    tags: {
      type: [String],
      default: [],
    },
    totalCopies: {
      type: Number,
      required: true,
      min: 0,
    },
    availableCopies: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: BOOK_STATUSES,
      default: 'ACTIVE',
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

bookSchema.index(
  { isbn: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { isDeleted: false, isbn: { $type: 'string' } },
  },
);
bookSchema.index({
  title: 'text',
  subtitle: 'text',
  authors: 'text',
  publisher: 'text',
  tags: 'text',
});
bookSchema.index({ categoryIds: 1, status: 1 });
bookSchema.index({ authors: 1, status: 1 });
bookSchema.index({ availableCopies: 1, totalCopies: 1, status: 1 });
bookSchema.index({ createdAt: -1 });

export const BookModel = model<Book>('Book', bookSchema);
