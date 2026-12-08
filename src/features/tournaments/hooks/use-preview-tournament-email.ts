import type { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { tournamentService } from '../services/tournament.service';

/**
 * Renders the email on the server, from the same template and sanitiser the
 * send uses, so the preview cannot drift from what families receive.
 */
export function usePreviewTournamentEmail(id: string) {
  return useMutation({
    mutationFn: (message: string) => tournamentService.previewEmail(id, message),
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(error?.response?.data?.message || 'Could not load the preview');
    },
  });
}
