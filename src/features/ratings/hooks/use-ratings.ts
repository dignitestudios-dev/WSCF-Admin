import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { ratingService, type MasterFileStatus } from '../services/rating.service';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';

export function useRatingRequests(
  page = 1,
  limit = 10,
  search = '',
  status: 'pending' | 'assigned' | 'unrated' = 'pending'
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['rating-requests', page, limit, search, status],
    queryFn: async () => {
      const response = await ratingService.getRatingRequests(page, limit, search, status);
      // Immediately sync the sidebar pending-count badge when viewing the default pending list
      if (status === 'pending' && !search && response?.pagination?.totalItems !== undefined) {
        queryClient.setQueryData(['rating-requests', 'pending-count'], {
          pagination: { totalItems: response.pagination.totalItems },
        });
      }
      return response;
    },
    refetchInterval: 10000, // Poll every 10 seconds in the background
    refetchOnWindowFocus: true,
  });
}

export function useInfiniteRatingRequests(
  search = '',
  status: 'pending' | 'assigned' | 'unrated' = 'pending'
) {
  const queryClient = useQueryClient();

  return useInfiniteList({
    queryKey: ['rating-requests', 'infinite', { search, status }],
    fetchPage: async (page) => {
      const response = await ratingService.getRatingRequests(page, LIST_BATCH_SIZE, search, status);
      // Keeps the sidebar's pending badge in step with the list on screen.
      if (page === 1 && status === 'pending' && !search && response?.pagination?.totalItems !== undefined) {
        queryClient.setQueryData(['rating-requests', 'pending-count'], {
          pagination: { totalItems: response.pagination.totalItems },
        });
      }
      return response;
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });
}

/** How many players are waiting — drives the sidebar badge. */
export function usePendingRatingCount() {
  return useQuery({
    queryKey: ['rating-requests', 'pending-count'],
    queryFn: () => ratingService.getRatingRequests(1, 1, '', 'pending'),
    select: (response) => response?.pagination?.totalItems ?? 0,
    refetchInterval: 10000, // Poll every 10 seconds in the background
    refetchOnWindowFocus: true,
  });
}

/**
 * Master file lookup for the assign panel.
 *
 * Disabled until there is something to search: the file is large, and an empty
 * query would pull the first page of every player in it for no reason.
 */
export function useMasterFileSearch(search: string, page = 1, limit = 10) {
  return useQuery({
    queryKey: ['master-file', search, page, limit],
    queryFn: () => ratingService.searchMasterFile(search, page, limit),
    enabled: search.trim().length > 0,
  });
}

/** The whole rating file, for its own page. */
export function useInfiniteMasterFile(search: string, status: MasterFileStatus | '') {
  return useInfiniteList({
    queryKey: ['master-file', 'infinite', { search, status }],
    fetchPage: (page) =>
      ratingService.searchMasterFile(search, page, LIST_BATCH_SIZE, status || undefined),
  });
}

export function useReleaseRating() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recordId: string) => ratingService.releaseRecord(recordId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['master-file'] });
      queryClient.invalidateQueries({ queryKey: ['rating-requests'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(response?.message || 'Rating released');
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to release the rating');
    },
  });
}

/** Players to pick from when assigning a record. Only fetched while picking. */
export function useAssignablePlayers(search: string, enabled: boolean) {
  return useQuery({
    queryKey: ['assignable-players', search],
    queryFn: () => ratingService.searchAssignablePlayers(search),
    select: (response) => response.data?.players ?? [],
    enabled,
    staleTime: 0,
  });
}

export function useAssignRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ recordId, playerProfileId }: { recordId: string; playerProfileId: string }) =>
      ratingService.assignRecord(recordId, playerProfileId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['master-file'] });
      queryClient.invalidateQueries({ queryKey: ['assignable-players'] });
      queryClient.invalidateQueries({ queryKey: ['rating-requests'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(response?.message || 'Rating assigned');
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      // The record may have been taken since the list loaded.
      queryClient.invalidateQueries({ queryKey: ['master-file'] });
      toast.error(error?.response?.data?.message || error?.message || 'Failed to assign the rating');
    },
  });
}

export function useAssignRating() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      childId,
      payload,
    }: {
      childId: string;
      payload: Parameters<typeof ratingService.assignRating>[1];
    }) => ratingService.assignRating(childId, payload),

    onSuccess: (response) => {
      // The queue, the badge, the master file and user profiles all update
      queryClient.invalidateQueries({ queryKey: ['rating-requests'] });
      queryClient.invalidateQueries({ queryKey: ['master-file'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(response?.message || 'Rating assigned');
    },

    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Failed to assign the rating'
      );
    },
  });
}
