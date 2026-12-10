import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { tournamentService } from '../services/tournament.service';

/** The tournament's divisions, each marked with whether this player meets its rules. */
export function useParticipantDivisions(tournamentId: string, participantId: string) {
  return useQuery({
    queryKey: ['participantDivisions', tournamentId, participantId],
    queryFn: async () => (await tournamentService.getParticipantDivisions(tournamentId, participantId)).data,
    enabled: !!tournamentId && !!participantId,
    // A grade or rating may have just been edited elsewhere.
    staleTime: 0,
  });
}

export function useSetParticipantDivision(tournamentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ participantId, divisionId }: { participantId: string; divisionId: string }) =>
      tournamentService.setParticipantDivision(tournamentId, participantId, divisionId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['tournamentParticipants', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['participantDivisions', tournamentId] });
      toast.success(response?.message || 'Division updated');
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || 'Failed to change the division');
    },
  });
}
