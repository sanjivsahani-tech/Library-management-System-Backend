import { Schema, model } from 'mongoose';

import {
  CATEGORY_STATUSES,
  type Category,
} from '../types/catalog.types.js';

const categorySchema = new Schema<Category>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      default: null,
      maxlength: 300,
    },
    status: {
      type: String,
      enum: CATEGORY_STATUSES,
      default: 'ACTIVE',
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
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

categorySchema.index(
  { slug: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);
categorySchema.index({ name: 1, status: 1 });
categorySchema.index({ status: 1, sortOrder: 1, name: 1 });

export const CategoryModel = model<Category>('Category', categorySchema);
