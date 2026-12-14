import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { playerService, type PlayerUpdate } from '../services/player.service';

/**
 * Everything that shows something about a player: their profile, the members
 * list and the parent's account page. Call after any change to one.
 */
export function invalidatePlayerQueries(queryClient: QueryClient) {
  ['player', 'memberships', 'users', 'user'].forEach((key) =>
    queryClient.invalidateQueries({ queryKey: [key] })
  );
}

export function usePlayer(id: string) {
  return useQuery({
    queryKey: ['player', id],
    queryFn: () => playerService.getPlayer(id),
    select: (response) => response.data.player,
    enabled: !!id,
  });
}

export function useUpdatePlayer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PlayerUpdate) => playerService.updatePlayer(id, data),
    onSuccess: () => invalidatePlayerQueries(queryClient),
  });
}

export function useDeactivatePlayer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => playerService.deactivatePlayer(id, reason),
    onSuccess: () => invalidatePlayerQueries(queryClient),
  });
}

export function useActivatePlayer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => playerService.activatePlayer(id),
    onSuccess: () => invalidatePlayerQueries(queryClient),
  });
}
