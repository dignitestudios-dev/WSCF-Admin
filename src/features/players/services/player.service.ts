import { axiosInstance } from '@/lib/axios';

/** Optional filters for the Master Player File. Empty string = not applied. */
export interface MasterFileFilters {
  gradeMin?: string;
  gradeMax?: string;
  ratingMin?: string;
  ratingMax?: string;
  /** A team id, or 'none' for players on no team. */
  team?: string;
  rated?: '' | 'rated' | 'unrated';
}

export interface ParentDetails {
  name?: string;
  phone?: string;
  email?: string;
  isPrimary?: boolean;
}

/**
 * The parent account behind a player. Its address and guardian details are
 * shared by every sibling on it.
 */
export interface PlayerAccount {
  _id: string;
  /** "coach" when a coach manages this player; otherwise a parent. */
  role?: 'player' | 'coach';
  name: string;
  email: string;
  phone?: string | null;
  isEmailVerified?: boolean;
  address?: {
    city?: string | null;
    streetAddress?: string | null;
    zipCode?: number | null;
  };
  parents?: {
    father?: ParentDetails;
    mother?: ParentDetails;
  };
}

/** One child in full, as GET /player/:id returns it to an admin. */
export interface PlayerProfile {
  _id: string;
  firstName: string;
  lastName: string;
  name: string;
  membershipId?: string | null;
  grade?: string | null;
  gender?: string | null;
  dob?: string | null;
  uscfId?: string | null;
  /** Optional, admin-set. */
  sigma?: string | null;
  rating?: number;
  ratingStatus: 'pending' | 'assigned' | 'unrated';
  ratingAssignedAt?: string | null;
  status: 'active' | 'inactive';
  deactivationReason?: string | null;
  createdAt: string;
  totalTournaments?: number;
  /** `name` is what to show: the team's name with its code. */
  team?: { _id: string; name: string; code?: string | null } | null;
  membership?: { _id: string; status: string; currentPeriodEnd?: string } | null;
  account?: PlayerAccount | null;
  /** Every change to the name, newest first. */
  nameHistory?: PlayerNameChange[];
}

export interface PlayerNameChange {
  _id: string;
  previousName: string;
  newName: string;
  changedBy: { userId: string; name: string | null; role: 'parent' | 'coach' | 'admin' };
  createdAt: string;
}

export interface PlayerUpdate {
  firstName?: string;
  lastName?: string;
  gender?: string;
  dob?: string;
  grade?: string;
  sigma?: string;
  streetAddress?: string;
  city?: string;
  zipCode?: number;
  parents?: {
    father?: { name?: string; phone?: string };
    mother?: { name?: string; phone?: string };
  };
}

export const playerService = {
  getPlayer: async (
    id: string
  ): Promise<{ success: boolean; message: string; data: { player: PlayerProfile } }> => {
    const response = await axiosInstance.get(`/player/${id}`);
    return response.data;
  },
  updatePlayer: async (id: string, data: PlayerUpdate): Promise<{ message: string }> => {
    const response = await axiosInstance.put(`/player/${id}`, data);
    return response.data;
  },
  /** Bars this one child; their siblings and the parent's sign-in are untouched. */
  deactivatePlayer: async (id: string, reason?: string): Promise<{ message: string }> => {
    const response = await axiosInstance.patch(`/player/${id}/deactivate`, { reason });
    return response.data;
  },
  activatePlayer: async (id: string): Promise<{ message: string }> => {
    const response = await axiosInstance.patch(`/player/${id}/activate`);
    return response.data;
  },
  /** The WinTD player list (Name, ID, Gr, Team, Local, Sigma) as a CSV. */
  exportMasterPlayerFile: async (filters: MasterFileFilters = {}): Promise<Blob> => {
    // Blank filters mean "no filter" and are left off the request.
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
    );
    const response = await axiosInstance.get(`/player/master-file/export`, {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};
