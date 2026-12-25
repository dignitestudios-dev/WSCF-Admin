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
  parentId: string | null;
  /** Set when the account that paid has since been deleted. */
  parentDeletedAt: string | null;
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

// The key the page password is exchanged for. Held in memory only, so a reload
// asks for the password again.
let revenueKey = '';
let onLocked = () => {};

export const revenueLock = {
  /** `locked` runs if the server stops accepting the key (it expires). */
  open: (key: string, locked: () => void) => {
    revenueKey = key;
    onLocked = locked;
  },
  close: () => {
    revenueKey = '';
    onLocked = () => {};
  },
};

async function read<Body>(url: string, params: object, responseType?: 'blob') {
  try {
    const response = await axiosInstance.get<Body>(url, {
      params: clean(params),
      headers: { 'x-revenue-key': revenueKey },
      responseType,
    });
    return response.data;
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 403) onLocked();
    throw error;
  }
}

export const revenueService = {
  unlock: async (password: string): Promise<string> => {
    const response = await axiosInstance.post('/revenue/unlock', { password });
    return response.data.data.key;
  },

  getSummary: (range: RevenueRange) =>
    read<{ data: RevenueSummary }>('/revenue/summary', range),

  getPayments: (filters: RevenueFilters, page: number, limit: number) =>
    read<{
      data: { payments: RevenuePayment[] };
      pagination: { totalPages: number; totalItems: number };
    }>('/revenue/payments', { ...filters, page, limit }),

  exportPayments: (filters: RevenueFilters) =>
    read<Blob>('/revenue/export', filters, 'blob'),
};
