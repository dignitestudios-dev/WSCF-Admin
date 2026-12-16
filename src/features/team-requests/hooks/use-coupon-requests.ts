import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { decisionError } from '../utils/decision-error';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';
import {
  couponRequestService,
  type CouponDecision,
  type CouponRequestStatus,
} from '../services/coupon-request.service';

export function useCouponRequests(status: CouponRequestStatus) {
  return useInfiniteList({
    queryKey: ['coupon-requests', 'infinite', status],
    fetchPage: (page) => couponRequestService.list(status, page, LIST_BATCH_SIZE),
  });
}

export function useAssignableCoupons(enabled: boolean) {
  return useQuery({
    queryKey: ['coupon-requests', 'assignable'],
    queryFn: couponRequestService.assignable,
    enabled,
    staleTime: 0,
  });
}

export function useCouponRequest(id: string) {
  return useQuery({ queryKey: ['coupon-requests', 'detail', id], queryFn: () => couponRequestService.get(id), staleTime: 0 });
}

export function useCouponDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (decision: CouponDecision) => couponRequestService.decide(decision),
    onSuccess: (response: { message?: string }) => toast.success(response.message ?? 'Saved'),
    onError: (error) => toast.error(decisionError(error)),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['coupon-requests'] });
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
    },
  });
}
