import type { FilterQuery } from 'mongoose';

import { CategoryModel } from '../models/category.model.js';
import type {
  Category,
  CategoryDocument,
  CategoryListFilters,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../types/catalog.types.js';

export class CategoryRepository {
  async create(payload: CreateCategoryInput): Promise<CategoryDocument> {
    return CategoryModel.create(payload);
  }

  async findById(categoryId: string): Promise<CategoryDocument | null> {
    return CategoryModel.findById(categoryId).exec();
  }

  async findActiveByIds(categoryIds: string[]): Promise<CategoryDocument[]> {
    return CategoryModel.find({
      _id: { $in: categoryIds },
      isDeleted: false,
      status: 'ACTIVE',
    }).exec();
  }

  async updateById(
    categoryId: string,
    payload: UpdateCategoryInput,
  ): Promise<CategoryDocument | null> {
    return CategoryModel.findOneAndUpdate(
      { _id: categoryId, isDeleted: false },
      payload,
      {
        new: true,
        runValidators: true,
      },
    ).exec();
  }

  async list(
    filters: CategoryListFilters,
  ): Promise<{ items: CategoryDocument[]; totalItems: number }> {
    const query: FilterQuery<Category> = {
      isDeleted: false,
    };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.search) {
      const expression = new RegExp(filters.search.trim(), 'i');
      query.$or = [{ name: expression }, { slug: expression }, { description: expression }];
    }

    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      CategoryModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      CategoryModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }
}

export const categoryRepository = new CategoryRepository();
