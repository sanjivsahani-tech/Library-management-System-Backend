import { BookModel } from '../../catalog/models/book.model.js';
import { TransactionModel } from '../../circulation/models/transaction.model.js';
import { FineModel } from '../../fine/models/fine.model.js';
import { MemberModel } from '../../member/models/member.model.js';
import type {
  CirculationSummary,
  DashboardStats,
  FineSummary,
  SummaryRangeQuery,
} from '../types/report.types.js';

type DateRangeMatch = {
  $gte?: Date;
  $lte?: Date;
};

function buildDateRange(from?: Date, to?: Date): DateRangeMatch | undefined {
  const range: DateRangeMatch = {};

  if (from) {
    range.$gte = from;
  }

  if (to) {
    range.$lte = to;
  }

  return Object.keys(range).length > 0 ? range : undefined;
}

export class ReportRepository {
  async getDashboardStats(range: SummaryRangeQuery): Promise<DashboardStats> {
    const [totalBooks, totalMembers, circulation, fines] = await Promise.all([
      this.getTotalBooks(),
      this.getTotalMembers(),
      this.getCirculationSummary(range),
      this.getFineSummary(range),
    ]);

    return {
      totalBooks,
      totalMembers,
      issuedBooksCount: circulation.issuedBooksCount,
      returnedBooksCount: circulation.returnedBooksCount,
      overdueBooksCount: circulation.overdueBooksCount,
      finesCollected: fines.finesCollected,
      unpaidFines: fines.unpaidFines,
    };
  }

  async getTotalBooks(): Promise<number> {
    return BookModel.countDocuments({
      isDeleted: false,
      status: { $ne: 'ARCHIVED' },
    }).exec();
  }

  async getTotalMembers(): Promise<number> {
    return MemberModel.countDocuments({
      isDeleted: false,
    }).exec();
  }

  async getCirculationSummary(
    range: SummaryRangeQuery,
  ): Promise<CirculationSummary> {
    const issueDateRange = buildDateRange(range.from, range.to);
    const returnDateRange = buildDateRange(range.from, range.to);

    const pipeline = [
      {
        $facet: {
          issued: [
            {
              $match: {
                ...(issueDateRange ? { issueDate: issueDateRange } : {}),
              },
            },
            { $count: 'count' },
          ],
          returned: [
            {
              $match: {
                status: 'RETURNED',
                ...(returnDateRange ? { returnDate: returnDateRange } : {}),
              },
            },
            { $count: 'count' },
          ],
          overdue: [
            {
              $match: {
                status: 'OVERDUE',
              },
            },
            { $count: 'count' },
          ],
        },
      },
    ];

    const [result] = await TransactionModel.aggregate<{
      issued: Array<{ count: number }>;
      returned: Array<{ count: number }>;
      overdue: Array<{ count: number }>;
    }>(pipeline).exec();

    return {
      issuedBooksCount: result?.issued[0]?.count ?? 0,
      returnedBooksCount: result?.returned[0]?.count ?? 0,
      overdueBooksCount: result?.overdue[0]?.count ?? 0,
    };
  }

  async getFineSummary(range: SummaryRangeQuery): Promise<FineSummary> {
    const paidAtRange = buildDateRange(range.from, range.to);

    const pipeline = [
      {
        $facet: {
          collected: [
            {
              $match: {
                amountPaid: { $gt: 0 },
                ...(paidAtRange ? { paidAt: paidAtRange } : {}),
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: '$amountPaid' },
              },
            },
          ],
          unpaid: [
            {
              $match: {
                outstandingAmount: { $gt: 0 },
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: '$outstandingAmount' },
              },
            },
          ],
          total: [
            {
              $group: {
                _id: null,
                total: { $sum: '$amount' },
              },
            },
          ],
        },
      },
    ];

    const [result] = await FineModel.aggregate<{
      collected: Array<{ total: number }>;
      unpaid: Array<{ total: number }>;
      total: Array<{ total: number }>;
    }>(pipeline).exec();

    return {
      finesCollected: Number((result?.collected[0]?.total ?? 0).toFixed(2)),
      unpaidFines: Number((result?.unpaid[0]?.total ?? 0).toFixed(2)),
      totalFines: Number((result?.total[0]?.total ?? 0).toFixed(2)),
    };
  }
}

export const reportRepository = new ReportRepository();
