import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { decisionError } from '../utils/decision-error';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';
import { teamRequestService, type TeamDecision, type TeamRequestFilter } from '../services/team-request.service';

export function useTeamRequests(status: TeamRequestFilter) {
  return useInfiniteList({
    queryKey: ['team-requests', 'infinite', status],
    fetchPage: (page) => teamRequestService.list(status, page, LIST_BATCH_SIZE),
  });
}

export function useTeamRequest(id: string) {
  return useQuery({ queryKey: ['team-requests', 'detail', id], queryFn: () => teamRequestService.get(id), staleTime: 0 });
}

export function useTeamDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (decision: TeamDecision) => teamRequestService.decide(decision),
    onSuccess: (response: { message?: string }) => toast.success(response.message ?? 'Saved'),
    onError: (error) => toast.error(decisionError(error)),
    // Also on failure: another admin may have decided it first.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests'] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });
}
