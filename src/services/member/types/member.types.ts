import type { HydratedDocument, Types } from 'mongoose';

export const MEMBER_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const MEMBERSHIP_TYPES = ['PUBLIC', 'STUDENT', 'FACULTY', 'STAFF'] as const;
export const MEMBER_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'firstName',
  'memberCode',
] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type MemberStatus = (typeof MEMBER_STATUSES)[number];
export type MembershipType = (typeof MEMBERSHIP_TYPES)[number];
export type MemberSortField = (typeof MEMBER_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export type MemberAddress = {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
};

export type Member = {
  _id: Types.ObjectId;
  userId?: Types.ObjectId | null;
  memberCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  address?: MemberAddress | null;
  membershipType: MembershipType;
  status: MemberStatus;
  joinedAt: Date;
  notes?: string | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type MemberDocument = HydratedDocument<Member>;

export type CreateMemberInput = {
  userId?: string;
  memberCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: MemberAddress;
  membershipType?: MembershipType;
  status?: MemberStatus;
  joinedAt?: Date;
  notes?: string;
};

export type UpdateMemberInput = Partial<CreateMemberInput>;

export type UpdateMemberStatusInput = {
  status: MemberStatus;
};

export type MemberListFilters = {
  page: number;
  limit: number;
  search?: string;
  status?: MemberStatus;
  membershipType?: MembershipType;
  sortBy: MemberSortField;
  sortOrder: SortOrder;
};

export type MemberResponse = {
  id: string;
  userId?: string | null;
  memberCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string | null;
  address?: MemberAddress | null;
  membershipType: MembershipType;
  status: MemberStatus;
  joinedAt: Date;
  notes?: string | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedMembers = {
  items: MemberResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};
