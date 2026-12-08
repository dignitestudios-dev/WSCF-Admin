import { useQuery } from '@tanstack/react-query';
import { tournamentService } from '../services/tournament.service';

/** Who an email to this tournament's registered families would reach. */
export function useTournamentEmailRecipients(id: string) {
  return useQuery({
    queryKey: ['tournament', id, 'email-recipients'],
    queryFn: () => tournamentService.getEmailRecipients(id),
    enabled: !!id,
    // Registrations change; the count shown next to Send should be current.
    staleTime: 0,
  });
}
