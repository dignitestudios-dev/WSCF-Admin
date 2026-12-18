import { useQuery } from '@tanstack/react-query';
import { couponRequestService } from '../services/coupon-request.service';
import { playerTeamRequestService } from '../services/player-team-request.service';
import { teamRequestService } from '../services/team-request.service';

// The keys sit under the same prefixes as the lists, so every decision that
// refreshes a list refreshes these numbers too.
const POLL = { refetchInterval: 10000, refetchOnWindowFocus: true } as const;

/** Team requests waiting for a decision. */
export function usePendingTeamRequestCount() {
  return useQuery({
    queryKey: ['team-requests', 'pending-count'],
    queryFn: () => teamRequestService.list('pending', 1, 1),
    select: (response) => response?.data?.pagination?.totalItems ?? 0,
    ...POLL,
  });
}

/** Parents' requests for a child to join a team. */
export function usePendingPlayerTeamRequestCount() {
  return useQuery({
    queryKey: ['team-requests', 'player-pending-count'],
    queryFn: () => playerTeamRequestService.list('pending', 1, 1),
    select: (response) => response?.data?.pagination?.totalItems ?? 0,
    ...POLL,
  });
}

/** Coupon code requests waiting for a decision. */
export function usePendingCouponRequestCount() {
  return useQuery({
    queryKey: ['coupon-requests', 'pending-count'],
    queryFn: () => couponRequestService.list('requested', 1, 1),
    select: (response) => response?.data?.pagination?.totalItems ?? 0,
    ...POLL,
  });
}
