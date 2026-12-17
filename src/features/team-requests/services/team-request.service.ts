import { axiosInstance } from '@/lib/axios';

export type TeamRequestFilter = 'pending' | 'approved' | 'rejected';
export type StepStatus = 'pending' | 'approved' | 'rejected';
export type RequestStep = 'claim' | 'team';

export interface TeamRequest {
  _id: string;
  type: 'claim' | 'create';
  claimStatus: StepStatus;
  teamStatus: StepStatus;
  reason: string | null;
  notes: string | null;
  /** Players the coach chose at signup; they join when the team is approved. */
  pickedPlayers: string[];
  details: { name: string | null; code?: string | null; meetingTimes: string; meetingAddress: string; sponsor: string };
  team: { _id: string; label: string; code: string | null } | null;
  coach: { _id: string; name: string; email: string; phone: string | null; clubName: string | null; status?: 'active' | 'inactive' } | null;
  timeline: { type: string; byName: string | null; byRole: 'coach' | 'admin'; reason: string | null; at: string }[];
  createdAt: string;
  /** Other coaches waiting on the same team. */
  otherClaims: { _id: string; coachName: string }[];
}

export interface TeamRequestsResponse {
  data: {
    requests: TeamRequest[];
    pagination: { totalItems: number; totalPages: number; currentPage: number };
  };
}

export interface TeamDecision {
  id: string;
  step: RequestStep;
  decision: 'approve' | 'reject';
  reason?: string;
  /** Given to a new team on approval. */
  code?: string;
}

export const teamRequestService = {
  list: async (status: TeamRequestFilter, page: number, limit: number): Promise<TeamRequestsResponse> => {
    const response = await axiosInstance.get<TeamRequestsResponse>('/team-request', {
      params: { status, page, limit },
    });
    return response.data;
  },
  get: async (id: string) => {
    const response = await axiosInstance.get<{ data: { request: TeamRequest } }>(`/team-request/${id}`);
    return response.data.data.request;
  },
  decide: async ({ id, step, ...body }: TeamDecision) => {
    const response = await axiosInstance.patch(`/team-request/${id}/${step}`, body);
    return response.data;
  },
};
