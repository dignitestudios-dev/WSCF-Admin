import { useQuery, useMutation } from '@tanstack/react-query';
import { membershipService, type MembershipStatusFilter } from '../services/membership.service';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';

export function useMemberships(page: number, limit: number, search: string, status?: MembershipStatusFilter) {
  return useQuery({
    queryKey: ['memberships', page, limit, search, status],
    queryFn: () => membershipService.getMemberships(page, limit, search, status),
  });
}

export function useInfiniteMemberships(search: string, status?: MembershipStatusFilter) {
  return useInfiniteList({
    queryKey: ['memberships', 'infinite', { search, status }],
    fetchPage: (page) => membershipService.getMemberships(page, LIST_BATCH_SIZE, search, status),
  });
}

export function useExportMemberships() {
  return useMutation({
    mutationFn: () => membershipService.exportMemberships(),
  });
}
