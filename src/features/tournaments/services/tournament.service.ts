import { axiosInstance } from '@/lib/axios';

export interface Tournament {
  _id: string;
  isDeleted: boolean;
  title: string;
  date: string;
  location: string;
  entryFee: number;
  payOnSite?: boolean;
  registrationCutoff?: string | null;
  status: string; // 'upcoming' | 'completed' etc
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface TournamentsResponse {
  success: boolean;
  message: string;
  data: {
    tournaments: Tournament[];
  };
  pagination: {
    totalItems: number;
    currentPage: number;
    itemsPerPage: number;
    totalPages: number;
  };
}

/** Set by the update endpoint only when the save moved the tournament's date. */
export interface TournamentRescheduled {
  previousDate: string;
  newDate: string;
  registeredCount: number;
}

export interface TournamentEmailRecipients {
  tournament: Pick<Tournament, '_id' | 'title' | 'date' | 'location'>;
  /** Registered children. */
  playerCount: number;
  /** Parent accounts that will get the email — siblings share one. */
  familyCount: number;
}

export interface SendTournamentEmailRequest {
  subject: string;
  /** The composer's HTML. The server sanitises it before it is sent. */
  message: string;
}

export const tournamentService = {
  getTournaments: async (page: number, limit: number, search: string = '', status?: string): Promise<TournamentsResponse> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (status) params.status = status;

    const response = await axiosInstance.get<TournamentsResponse>('/tournament', { params });
    return response.data;
  },

  createTournament: async (data: any): Promise<any> => {
    const response = await axiosInstance.post('/tournament', data);
    return response.data;
  },

  getTournament: async (id: string): Promise<any> => {
    const response = await axiosInstance.get(`/tournament/${id}`);
    return response.data;
  },

  updateTournament: async (id: string, data: any): Promise<any> => {
    const response = await axiosInstance.put(`/tournament/${id}`, data);
    return response.data;
  },

  getEmailRecipients: async (id: string): Promise<{ data: TournamentEmailRecipients }> => {
    const response = await axiosInstance.get(`/tournament/${id}/email/recipients`);
    return response.data;
  },

  /** The exact email the families would receive, as a full HTML document. */
  previewEmail: async (id: string, message: string): Promise<{ data: { html: string } }> => {
    const response = await axiosInstance.post(`/tournament/${id}/email/preview`, { message });
    return response.data;
  },

  sendEmail: async (
    id: string,
    data: SendTournamentEmailRequest
  ): Promise<{ message: string; data: { familyCount: number } }> => {
    const response = await axiosInstance.post(`/tournament/${id}/email`, data);
    return response.data;
  },

  getTournamentParticipants: async (id: string, page: number, limit: number, search?: string): Promise<any> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    const response = await axiosInstance.get(`/tournament/${id}/participants`, { params });
    return response.data;
  },

  /** Admin-only. Sets (or clears, with null) the team recorded on ONE entry. */
  setParticipantTeam: async (id: string, participantId: string, teamId: string | null): Promise<any> => {
    const response = await axiosInstance.patch(`/tournament/${id}/participants/${participantId}/team`, { teamId });
    return response.data;
  },

  deleteTournament: async (id: string): Promise<any> => {
    const response = await axiosInstance.delete(`/tournament/${id}`);
    return response.data;
  },

  exportTournamentParticipants: async (id: string, divisionId?: string): Promise<Blob> => {
    const params: any = {};
    if (divisionId) params.divisionId = divisionId;
    const response = await axiosInstance.get(`/tournament/${id}/participants/export`, {
      params,
      responseType: 'blob'
    });
    return response.data;
  },

  /** Admin-only. Rejected unless the tournament has actually started. */
  markCompleted: async (id: string) => {
    const response = await axiosInstance.patch(`/tournament/${id}/complete`);
    return response.data;
  },
  getUserHistory: async (userId: string, status: string, page: number, limit: number): Promise<any> => {
    const response = await axiosInstance.get(`/tournament/user-history/${userId}`, {
      params: { status, page, limit }
    });
    return response.data;
  },
};
