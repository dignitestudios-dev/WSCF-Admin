import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userService, type AccountRoleFilter, type EmailVerifiedFilter } from '../services/user.service';
import { LIST_BATCH_SIZE, useInfiniteList } from '@/hooks/use-infinite-list';

/** The accounts list, a batch at a time as it is scrolled. */
export function useInfiniteUsers(
  search: string = '',
  emailVerified: EmailVerifiedFilter = 'all',
  role: AccountRoleFilter = 'all'
) {
  return useInfiniteList({
    queryKey: ['users', 'infinite', { search, emailVerified, role }],
    fetchPage: (page) => userService.getUsers(page, LIST_BATCH_SIZE, search, emailVerified, role),
  });
}

/** Suspends an account, or restores it. Both need a reason, which is logged. */
export function useAccountAccess(id: string) {
  const queryClient = useQueryClient();
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['user', id] });
    queryClient.invalidateQueries({ queryKey: ['users'] });
  };

  const suspend = useMutation({
    mutationFn: (reason: string) => userService.suspendUser(id, reason),
    onSuccess: refresh,
  });
  const reinstate = useMutation({
    mutationFn: (reason: string) => userService.reinstateUser(id, reason),
    onSuccess: refresh,
  });

  return { suspend, reinstate };
}

/** A delete or restore changes users, teams, requests and members at once. */
function useRefreshAfterTrash() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ['users', 'user', 'trash', 'account-activity', 'teams', 'team-requests', 'coupon-requests']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}

export function useDeleteAccount() {
  const refresh = useRefreshAfterTrash();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => userService.deleteUser(id, reason),
    onSuccess: refresh,
  });
}

export function useRestoreAccount() {
  const refresh = useRefreshAfterTrash();
  return useMutation({
    mutationFn: (id: string) => userService.restoreUser(id),
    // A refusal usually means the list is out of date, so both ways refresh.
    onSettled: refresh,
  });
}

export function useDeletionWarnings(id: string | null) {
  return useQuery({
    queryKey: ['user', id, 'deletion-warnings'],
    queryFn: () => userService.getDeletionWarnings(id as string),
    enabled: !!id,
  });
}

export function useTrash() {
  return useQuery({
    queryKey: ['trash'],
    queryFn: userService.getTrash,
    refetchOnMount: 'always',
  });
}

export function useAccountActivity() {
  return useInfiniteList({
    queryKey: ['account-activity', 'infinite'],
    fetchPage: (page) => userService.getActivity(page, LIST_BATCH_SIZE),
  });
}

export function useUserDetails(id: string) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => userService.getUserDetails(id),
    select: (response) => response.data,
    enabled: !!id,
  });
}
