import type { Types } from 'mongoose';

export type SoftDeleteFields = {
  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;
};

export function activeRecordFilter<T extends Record<string, unknown>>(
  filter: T = {} as T,
) {
  return {
    ...filter,
    isDeleted: false,
  };
}

export function softDeleteUpdate(deletedBy?: Types.ObjectId | null) {
  return {
    isDeleted: true,
    deletedAt: new Date(),
    ...(deletedBy ? { deletedBy } : {}),
  };
}

export function restoreSoftDeletedRecord() {
  return {
    isDeleted: false,
    deletedAt: null,
    deletedBy: null,
  };
}

export function partialUniqueActiveFilter() {
  return {
    isDeleted: false,
  };
}
