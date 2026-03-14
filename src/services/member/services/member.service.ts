import { randomUUID } from 'node:crypto';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  memberRepository,
  type MemberRepository,
} from '../repositories/member.repository.js';
import type {
  CreateMemberInput,
  MemberDocument,
  MemberListFilters,
  MemberResponse,
  PaginatedMembers,
  UpdateMemberInput,
} from '../types/member.types.js';

export class MemberService {
  constructor(private readonly repository: MemberRepository) {}

  async createMember(payload: CreateMemberInput): Promise<MemberResponse> {
    const member = await this.repository.create({
      ...payload,
      memberCode: payload.memberCode ?? this.generateMemberCode(),
      status: payload.status ?? 'ACTIVE',
      membershipType: payload.membershipType ?? 'PUBLIC',
      joinedAt: payload.joinedAt ?? new Date(),
    });

    return this.toResponse(member);
  }

  async updateMember(
    memberId: string,
    payload: UpdateMemberInput,
  ): Promise<MemberResponse> {
    await this.ensureMemberExists(memberId);

    const updatedMember = await this.repository.updateById(memberId, payload);

    if (!updatedMember) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }

    return this.toResponse(updatedMember);
  }

  async getMemberById(memberId: string): Promise<MemberResponse> {
    const member = await this.repository.findActiveById(memberId);

    if (!member) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }

    return this.toResponse(member);
  }

  async listMembers(filters: MemberListFilters): Promise<PaginatedMembers> {
    const { items, totalItems } = await this.repository.list(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((member) => this.toResponse(member)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  async updateMemberStatus(
    memberId: string,
    status: 'ACTIVE' | 'INACTIVE',
  ): Promise<MemberResponse> {
    await this.ensureMemberExists(memberId);

    const updatedMember = await this.repository.updateStatus(memberId, status);

    if (!updatedMember) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }

    return this.toResponse(updatedMember);
  }

  async deleteMember(memberId: string): Promise<void> {
    await this.ensureMemberExists(memberId);

    const deletedMember = await this.repository.softDelete(memberId);

    if (!deletedMember) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }
  }

  private async ensureMemberExists(memberId: string) {
    const member = await this.repository.findById(memberId);

    if (!member || member.isDeleted) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }
  }

  private generateMemberCode() {
    return `MBR-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
  }

  private toResponse(member: MemberDocument): MemberResponse {
    return {
      id: member._id.toString(),
      userId: member.userId ? member.userId.toString() : null,
      memberCode: member.memberCode,
      firstName: member.firstName,
      lastName: member.lastName,
      fullName: `${member.firstName} ${member.lastName}`.trim(),
      email: member.email,
      phone: member.phone ?? null,
      address: member.address ?? null,
      membershipType: member.membershipType,
      status: member.status,
      joinedAt: member.joinedAt,
      notes: member.notes ?? null,
      isDeleted: member.isDeleted,
      deletedAt: member.deletedAt ?? null,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }
}

export const memberService = new MemberService(memberRepository);
