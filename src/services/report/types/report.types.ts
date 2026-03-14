export type SummaryRangeQuery = {
  from?: Date;
  to?: Date;
};

export type DashboardStats = {
  totalBooks: number;
  totalMembers: number;
  issuedBooksCount: number;
  returnedBooksCount: number;
  overdueBooksCount: number;
  finesCollected: number;
  unpaidFines: number;
};

export type CirculationSummary = {
  issuedBooksCount: number;
  returnedBooksCount: number;
  overdueBooksCount: number;
};

export type FineSummary = {
  finesCollected: number;
  unpaidFines: number;
  totalFines: number;
};

export type ReportSummaryResponse = {
  dashboard: DashboardStats;
  circulation: CirculationSummary;
  fines: FineSummary;
};
