import type { AxiosError } from 'axios';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
import { tournamentService, type SendTournamentEmailRequest } from '../services/tournament.service';

export function useSendTournamentEmail(id: string) {
  return useMutation({
    mutationFn: (data: SendTournamentEmailRequest) => tournamentService.sendEmail(id, data),
    onSuccess: (response) => {
      toast.success(response.message || 'Your email is on its way.');
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to send the email');
    },
  });
}
