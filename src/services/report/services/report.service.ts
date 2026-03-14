import {
  reportRepository,
  type ReportRepository,
} from '../repositories/report.repository.js';
import type {
  CirculationSummary,
  DashboardStats,
  FineSummary,
  ReportSummaryResponse,
  SummaryRangeQuery,
} from '../types/report.types.js';

export class ReportService {
  constructor(private readonly repository: ReportRepository) {}

  async getDashboardStats(range: SummaryRangeQuery): Promise<DashboardStats> {
    return this.repository.getDashboardStats(range);
  }

  async getCirculationSummary(
    range: SummaryRangeQuery,
  ): Promise<CirculationSummary> {
    return this.repository.getCirculationSummary(range);
  }

  async getFineSummary(range: SummaryRangeQuery): Promise<FineSummary> {
    return this.repository.getFineSummary(range);
  }

  async getSystemSummary(
    range: SummaryRangeQuery,
  ): Promise<ReportSummaryResponse> {
    const [dashboard, circulation, fines] = await Promise.all([
      this.repository.getDashboardStats(range),
      this.repository.getCirculationSummary(range),
      this.repository.getFineSummary(range),
    ]);

    return {
      dashboard,
      circulation,
      fines,
    };
  }
}

export const reportService = new ReportService(reportRepository);
