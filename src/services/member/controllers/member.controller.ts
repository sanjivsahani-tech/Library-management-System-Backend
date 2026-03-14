import type { Request, Response } from 'express';

import {
  sendCreated,
  sendNoContent,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import { memberService, type MemberService } from '../services/member.service.js';
import type {
  CreateMemberInput,
  MemberListFilters,
  UpdateMemberInput,
  UpdateMemberStatusInput,
} from '../types/member.types.js';

export class MemberController {
  constructor(private readonly service: MemberService) {}

  private getMemberId(request: Request) {
    return (request.params as { memberId: string }).memberId;
  }

  createMember = asyncHandler(async (request: Request, response: Response) => {
    const member = await this.service.createMember(request.body as CreateMemberInput);

    return sendCreated(response, member, {
      message: 'Member created successfully.',
    });
  });

  updateMember = asyncHandler(async (request: Request, response: Response) => {
    const member = await this.service.updateMember(
      this.getMemberId(request),
      request.body as UpdateMemberInput,
    );

    return sendSuccess(response, member, {
      message: 'Member updated successfully.',
    });
  });

  getMemberById = asyncHandler(async (request: Request, response: Response) => {
    const member = await this.service.getMemberById(this.getMemberId(request));

    return sendSuccess(response, member, {
      message: 'Member fetched successfully.',
    });
  });

  listMembers = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.listMembers(
      request.query as unknown as MemberListFilters,
    );

    return sendSuccess(response, result, {
      message: 'Members fetched successfully.',
    });
  });

  updateMemberStatus = asyncHandler(async (request: Request, response: Response) => {
    const payload = request.body as UpdateMemberStatusInput;

    const member = await this.service.updateMemberStatus(
      this.getMemberId(request),
      payload.status,
    );

    return sendSuccess(response, member, {
      message: 'Member status updated successfully.',
    });
  });

  deleteMember = asyncHandler(async (request: Request, response: Response) => {
    await this.service.deleteMember(this.getMemberId(request));

    return sendNoContent(response);
  });
}

export const memberController = new MemberController(memberService);
