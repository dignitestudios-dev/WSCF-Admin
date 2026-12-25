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
  action: 'suspended' | 'reinstated' | 'deleted' | 'restored' | 'purged';
  /** Optional for everything but a suspension. */
  reason: string | null;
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
      /** Set when the account was deleted; the page is then read only. */
      deletion: { deletedAt: string | null; deletedByName: string | null; canRestore: boolean } | null;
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

/** A deleted account that can still be restored. */
export interface TrashedAccount {
  _id: string;
  role: AccountRole;
  name: string;
  email: string;
  deletedAt: string;
  deletedByName: string | null;
  restorableUntil: string;
}

export interface AccountActivityEntry {
  _id: string;
  userId: string;
  action: 'deleted' | 'restored' | 'purged';
  reason: string | null;
  adminName: string | null;
  createdAt: string;
  name: string;
  email: string | null;
  role: AccountRole | null;
}

export interface DeletionWarnings {
  players: number;
  activeMemberships: number;
  upcomingEntries: number;
}

export const userService = {
  deleteUser: async (id: string, reason: string) => {
    const response = await axiosInstance.delete(`/user/${id}`, { data: reason ? { reason } : {} });
    return response.data;
  },
  getDeletionWarnings: async (id: string): Promise<DeletionWarnings> => {
    const response = await axiosInstance.get(`/user/${id}/deletion-warnings`);
    return response.data.data;
  },
  getTrash: async (): Promise<{ accounts: TrashedAccount[]; restoreDays: number }> => {
    const response = await axiosInstance.get('/user/trash');
    return response.data.data;
  },
  restoreUser: async (id: string) => {
    const response = await axiosInstance.post(`/user/${id}/restore`);
    return response.data;
  },
  getActivity: async (
    page: number,
    limit: number
  ): Promise<{ data: { entries: AccountActivityEntry[]; pagination: UsersResponse['data']['pagination'] } }> => {
    const response = await axiosInstance.get('/user/activity-log', { params: { page, limit } });
    return response.data;
  },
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
