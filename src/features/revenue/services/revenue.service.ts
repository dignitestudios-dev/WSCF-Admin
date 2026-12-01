import { axiosInstance } from '@/lib/axios';

export type RevenueSource = 'paypal' | 'coupon' | 'onsite';
export type RevenueCategory = 'membership' | 'tournament';
export type RevenueStatus =
  | 'received'
  | 'unbilled'
  | 'invoiced'
  | 'due_at_venue'
  | 'refunded'
  | 'held';

export interface Figure {
  amount: number;
  count: number;
}

export type RevenueFigures = Record<
  | 'received'
  | 'paypal'
  | 'couponPaid'
  | 'unbilled'
  | 'invoiced'
  | 'onSite'
  | 'refunded'
  | 'held',
  Figure
>;

export type RevenueGroup = RevenueFigures & { key: string };

export interface RevenueSummary {
  totals: RevenueFigures;
  byCategory: RevenueGroup[];
  byMonth: RevenueGroup[];
  byTournament: (RevenueGroup & { title: string; date: string | null })[];
  byOrganization: (RevenueGroup & { name: string; code: string })[];
}

export interface RevenuePayment {
  _id: string;
  date: string;
  source: RevenueSource;
  category: RevenueCategory;
  status: RevenueStatus;
  amount: number;
  reference: string;
  player: string;
  parent: string;
  parentEmail: string;
  tournament: string;
  organization: string;
  couponCode: string;
}

/** Days are `YYYY-MM-DD` in Central Time; empty means no bound. */
export interface RevenueRange {
  from?: string;
  to?: string;
}

export interface RevenueFilters extends RevenueRange {
  source?: string;
  category?: string;
  status?: string;
  search?: string;
}

// An empty filter is left out rather than sent as an empty string, which the
// server would reject.
const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value));

export const revenueService = {
  getSummary: async (
    range: RevenueRange
  ): Promise<{ data: RevenueSummary }> => {
    const response = await axiosInstance.get('/revenue/summary', {
      params: clean(range),
    });
    return response.data;
  },

  getPayments: async (
    filters: RevenueFilters,
    page: number,
    limit: number
  ): Promise<{
    data: { payments: RevenuePayment[] };
    pagination: { totalPages: number; totalItems: number };
  }> => {
    const response = await axiosInstance.get('/revenue/payments', {
      params: clean({ ...filters, page, limit }),
    });
    return response.data;
  },

  exportPayments: async (filters: RevenueFilters): Promise<Blob> => {
    const response = await axiosInstance.get('/revenue/export', {
      params: clean(filters),
      responseType: 'blob',
    });
    return response.data;
  },
};
