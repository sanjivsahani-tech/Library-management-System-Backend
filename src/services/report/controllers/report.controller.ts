import type { Request, Response } from 'express';

import { sendSuccess } from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import { reportService, type ReportService } from '../services/report.service.js';
import type { SummaryRangeQuery } from '../types/report.types.js';

function toRangeQuery(request: Request): SummaryRangeQuery {
  const query = request.query as Record<string, string | undefined>;

  return {
    ...(query.from ? { from: new Date(query.from) } : {}),
    ...(query.to ? { to: new Date(query.to) } : {}),
  };
}

export class ReportController {
  constructor(private readonly service: ReportService) {}

  getDashboardStats = asyncHandler(async (request: Request, response: Response) => {
    const stats = await this.service.getDashboardStats(toRangeQuery(request));

    return sendSuccess(response, stats, {
      message: 'Dashboard stats fetched successfully.',
    });
  });

  getCirculationSummary = asyncHandler(async (request: Request, response: Response) => {
    const summary = await this.service.getCirculationSummary(toRangeQuery(request));

    return sendSuccess(response, summary, {
      message: 'Circulation summary fetched successfully.',
    });
  });

  getFineSummary = asyncHandler(async (request: Request, response: Response) => {
    const summary = await this.service.getFineSummary(toRangeQuery(request));

    return sendSuccess(response, summary, {
      message: 'Fine summary fetched successfully.',
    });
  });

  getSystemSummary = asyncHandler(async (request: Request, response: Response) => {
    const summary = await this.service.getSystemSummary(toRangeQuery(request));

    return sendSuccess(response, summary, {
      message: 'System summary fetched successfully.',
    });
  });
}

export const reportController = new ReportController(reportService);
