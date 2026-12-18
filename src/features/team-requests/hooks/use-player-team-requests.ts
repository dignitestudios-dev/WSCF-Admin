import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { decisionError } from '../utils/decision-error';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';
import { playerTeamRequestService, type PlayerTeamRequestStatus } from '../services/player-team-request.service';

// Under the team-requests prefix, so a team decision refreshes these too.
export function usePlayerTeamRequests(status: PlayerTeamRequestStatus) {
  return useInfiniteList({
    queryKey: ['team-requests', 'players', status],
    fetchPage: (page) => playerTeamRequestService.list(status, page, LIST_BATCH_SIZE),
  });
}

export function usePlayerTeamDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: playerTeamRequestService.decide,
    onSuccess: (response: { message?: string }) => toast.success(response.message ?? 'Saved'),
    onError: (error) => toast.error(decisionError(error)),
    // Also on failure: another admin may have decided it first.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests'] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });
}
