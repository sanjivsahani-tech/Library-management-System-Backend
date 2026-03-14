import type { FilterQuery } from 'mongoose';

import { MemberModel } from '../models/member.model.js';
import type {
  CreateMemberInput,
  Member,
  MemberDocument,
  MemberListFilters,
  UpdateMemberInput,
} from '../types/member.types.js';

export class MemberRepository {
  async create(payload: CreateMemberInput): Promise<MemberDocument> {
    return MemberModel.create(payload);
  }

  async findById(memberId: string): Promise<MemberDocument | null> {
    return MemberModel.findById(memberId).exec();
  }

  async findActiveById(memberId: string): Promise<MemberDocument | null> {
    return MemberModel.findOne({ _id: memberId, isDeleted: false }).exec();
  }

  async updateById(
    memberId: string,
    payload: UpdateMemberInput,
  ): Promise<MemberDocument | null> {
    return MemberModel.findOneAndUpdate(
      { _id: memberId, isDeleted: false },
      payload,
      {
        new: true,
        runValidators: true,
      },
    ).exec();
  }

  async updateStatus(
    memberId: string,
    status: Member['status'],
  ): Promise<MemberDocument | null> {
    return MemberModel.findOneAndUpdate(
      { _id: memberId, isDeleted: false },
      { status },
      {
        new: true,
        runValidators: true,
      },
    ).exec();
  }

  async softDelete(memberId: string): Promise<MemberDocument | null> {
    return MemberModel.findOneAndUpdate(
      { _id: memberId, isDeleted: false },
      {
        isDeleted: true,
        deletedAt: new Date(),
        status: 'INACTIVE',
      },
      {
        new: true,
      },
    ).exec();
  }

  async list(
    filters: MemberListFilters,
  ): Promise<{ items: MemberDocument[]; totalItems: number }> {
    const query: FilterQuery<Member> = {
      isDeleted: false,
    };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.membershipType) {
      query.membershipType = filters.membershipType;
    }

    if (filters.search) {
      const normalizedSearch = filters.search.trim();
      const searchExpression = new RegExp(normalizedSearch, 'i');

      query.$or = [
        { memberCode: searchExpression },
        { firstName: searchExpression },
        { lastName: searchExpression },
        { email: searchExpression },
        { phone: searchExpression },
      ];
    }

    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      MemberModel.find(query)
        .sort({ [filters.sortBy]: sortDirection })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      MemberModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }
}

export const memberRepository = new MemberRepository();
