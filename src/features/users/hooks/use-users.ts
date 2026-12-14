import { useQuery } from '@tanstack/react-query';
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

export function useUserDetails(id: string) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => userService.getUserDetails(id),
    select: (response) => response.data,
    enabled: !!id,
  });
}
