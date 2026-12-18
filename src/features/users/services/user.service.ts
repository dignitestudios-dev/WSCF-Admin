/**
 * A "user" is a parent or coach account: one login, one billing identity. Their
 * players are in `features/players`.
 */
import { axiosInstance } from '@/lib/axios';

/** Narrows the users list by whether the parent has confirmed their email. */
export type EmailVerifiedFilter = 'all' | 'verified' | 'unverified';

/** "player" is what the API calls a parent account. */
export type AccountRole = 'player' | 'coach';

export type AccountRoleFilter = 'all' | AccountRole;

/** A row of GET /user. */
export interface UserListItem {
  _id: string;
  /** "inactive" is a suspended account. */
  status: 'active' | 'inactive';
  role: AccountRole;
  clubName: string | null;
  name: string;
  email: string;
  isEmailVerified: boolean;
  phone: string | null;
  city: string | null;
  createdAt: string;
  players: { _id: string; name: string }[];
  activeMemberCount: number;
}

export interface UsersResponse {
  success: boolean;
  message: string;
  data: {
    users: UserListItem[];
    pagination: {
      totalItems: number;
      currentPage: number;
      itemsPerPage: number;
      totalPages: number;
    };
  };
}

export interface Guardian {
  relation: 'father' | 'mother' | null;
  name: string | null;
  email: string | null;
  phone: string | null;
}

export interface AccountPlayer {
  _id: string;
  name: string;
  membershipId: string | null;
  grade: string | null;
  rating?: number;
  ratingStatus: 'pending' | 'assigned' | 'unrated';
  status: 'active' | 'inactive';
  team: { _id: string; name: string } | null;
  /** Null when no membership was ever bought. */
  membership: { status: string; currentPeriodEnd?: string } | null;
}

export interface AccountAuditEntry {
  _id: string;
  action: 'suspended' | 'reinstated';
  reason: string;
  adminName: string | null;
  createdAt: string;
}

export interface UserDetailsResponse {
  success: boolean;
  message: string;
  data: {
    user: {
      _id: string;
      role: AccountRole;
      status: 'active' | 'inactive';
      suspension: { reason: string | null; suspendedAt: string | null } | null;
      coach: {
        clubName: string | null;
        safePlayAcceptedAt: string | null;
        parentReleaseAcceptedAt: string | null;
      } | null;
      name: string;
      email: string;
      isEmailVerified: boolean;
      phone: string | null;
      address: { city?: string | null; streetAddress?: string | null; zipCode?: number | null };
      createdAt: string;
    };
    /** Null on a coach's account, which has no guardians. */
    primaryParent: Guardian | null;
    secondaryParent: Guardian | null;
    players: AccountPlayer[];
    auditLog: AccountAuditEntry[];
  };
}

export const userService = {
  getUsers: async (
    page: number,
    limit: number,
    search: string = '',
    emailVerified: EmailVerifiedFilter = 'all',
    role: AccountRoleFilter = 'all'
  ): Promise<UsersResponse> => {
    const response = await axiosInstance.get<UsersResponse>('/user', {
      params: {
        page,
        limit,
        search,
        ...(role !== 'all' && { role }),
        // 'all' is the absence of a filter, so it is not sent.
        ...(emailVerified !== 'all' && {
          emailVerified: emailVerified === 'verified' ? 'true' : 'false',
        }),
      },
    });
    return response.data;
  },
  getUserDetails: async (id: string): Promise<UserDetailsResponse> => {
    const response = await axiosInstance.get<UserDetailsResponse>(`/user/${id}`);
    return response.data;
  },
  suspendUser: async (id: string, reason: string) => {
    const response = await axiosInstance.patch(`/user/${id}/suspend`, { reason });
    return response.data;
  },
  reinstateUser: async (id: string, reason: string) => {
    const response = await axiosInstance.patch(`/user/${id}/reinstate`, { reason });
    return response.data;
  },
  exportUsers: async (): Promise<Blob> => {
    const response = await axiosInstance.get(`/user/export`, { responseType: 'blob' });
    return response.data;
  },
};
