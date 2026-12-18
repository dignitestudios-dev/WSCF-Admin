import { axiosInstance } from '@/lib/axios';

export type PlayerTeamRequestStatus = 'pending' | 'rejected' | 'approved';

export interface PlayerTeamRequest {
  _id: string;
  status: PlayerTeamRequestStatus | 'closed';
  reason: string | null;
  teamLabel: string;
  playerName: string;
  grade: number | null;
  parentName: string;
  parentEmail: string | null;
  decidedByName: string | null;
  updatedAt: string;
}

export const playerTeamRequestService = {
  list: async (status: PlayerTeamRequestStatus, page: number, limit: number) => {
    const response = await axiosInstance.get<{
      data: { requests: PlayerTeamRequest[]; pagination: { totalPages: number; totalItems: number } };
    }>('/player-team-request', { params: { status, page, limit } });
    return response.data;
  },
  decide: async ({ id, ...body }: { id: string; decision: 'approve' | 'reject'; reason?: string }) => {
    const response = await axiosInstance.patch(`/player-team-request/${id}`, body);
    return response.data;
  },
};
