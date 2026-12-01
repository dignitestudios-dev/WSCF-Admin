import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  revenueService,
  type RevenueFilters,
  type RevenueRange,
} from '../services/revenue.service';

// Money changes outside this screen (payments, invoices marked paid), so what
// was loaded a few minutes ago is refetched on every visit.
const FRESH = { staleTime: 0, placeholderData: keepPreviousData } as const;

export function useRevenueSummary(range: RevenueRange) {
  return useQuery({
    queryKey: ['revenue', 'summary', range.from, range.to],
    queryFn: () => revenueService.getSummary(range),
    ...FRESH,
  });
}

export function useRevenuePayments(
  filters: RevenueFilters,
  page: number,
  limit: number
) {
  const { from, to, source, category, status, search } = filters;

  return useQuery({
    queryKey: ['revenue', 'payments', from, to, source, category, status, search, page, limit],
    queryFn: () => revenueService.getPayments(filters, page, limit),
    ...FRESH,
  });
}
