import { axiosInstance } from '@/lib/axios';

/** A player waiting for — or already given — a rating. */
export interface RatingRequestPlayer {
  _id: string;
  firstName: string;
  lastName: string;
  grade: string | null;
  rating: number;
  membershipId: string | null;
  ratingStatus: 'pending' | 'assigned' | 'unrated';
  ratingAssignedAt: string | null;
  /** Optional, admin-set. Independent of whether a rating was assigned. */
  sigma: string | null;
  createdAt: string;
  /** The parent account, populated by the API. */
  userId: {
    _id: string;
    name: string;
    email: string;
    role?: string;
    parents?: {
      father?: { name?: string; email?: string; phone?: string; isPrimary?: boolean };
      mother?: { name?: string; email?: string; phone?: string; isPrimary?: boolean };
    };
  } | null;
  /** The linked master file record, populated once assigned. */
  masterPlayerId: {
    _id: string;
    rawName: string;
    firstName: string;
    lastName: string;
    localRating: number;
    uscfId: string | null;
  } | null;
}

/** One row of the imported master players file. */
export interface MasterFileRecord {
  _id: string;
  rawName: string;
  firstName: string;
  lastName: string;
  localRating: number;
  grade: string | null;
  team: string | null;
  uscfId: string | null;
  /**
   * A record already given to a player. Shown rather than hidden, so an admin
   * can see the record exists and is taken instead of assuming the import
   * missed it.
   */
  isClaimed: boolean;
  sigma?: string | null;
  /** The player holding this record, when there is one. */
  player?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    membershipId?: string | null;
    rating: number;
    ratingStatus: 'pending' | 'assigned' | 'unrated';
    /** "coach" when a coach manages this player. */
    ownerRole?: string | null;
  } | null;
}

export type MasterFileStatus = 'taken' | 'available';

export interface MasterFileCounts {
  total: number;
  taken: number;
  available: number;
}

/** A registered player a rating-file record can be given to. */
export interface AssignablePlayer {
  _id: string;
  firstName: string;
  lastName: string;
  grade: string | null;
  membershipId: string | null;
  rating: number;
  ratingStatus: 'pending' | 'assigned' | 'unrated';
  /** The record they hold now, which assigning another one frees. */
  masterPlayerId?: string | null;
  userId: { _id: string; name: string; email: string; role?: string } | null;
}

interface Paginated<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export const ratingService = {
  getRatingRequests: async (
    page = 1,
    limit = 10,
    search = '',
    status: 'pending' | 'assigned' | 'unrated' = 'pending'
  ): Promise<Paginated<{ players: RatingRequestPlayer[] }>> => {
    const response = await axiosInstance.get('/player/rating-requests', {
      params: { page, limit, search, status },
    });
    return response.data;
  },

  searchMasterFile: async (
    search = '',
    page = 1,
    limit = 10,
    status?: MasterFileStatus
  ): Promise<Paginated<{ records: MasterFileRecord[]; counts: MasterFileCounts }>> => {
    const response = await axiosInstance.get('/player/master-file', {
      params: { search, page, limit, status },
    });
    return response.data;
  },

  /** Takes a record back from its player, who becomes unrated. */
  releaseRecord: async (recordId: string): Promise<{ message: string }> => {
    const response = await axiosInstance.post(`/player/master-file/${recordId}/release`);
    return response.data;
  },

  searchAssignablePlayers: async (
    search: string
  ): Promise<Paginated<{ players: AssignablePlayer[] }>> => {
    const response = await axiosInstance.get('/player/master-file/assignable-players', {
      params: { search },
    });
    return response.data;
  },

  /** Gives a free record to a player. */
  assignRecord: async (
    recordId: string,
    playerProfileId: string
  ): Promise<{ message: string }> => {
    const response = await axiosInstance.post(`/player/master-file/${recordId}/assign`, {
      playerProfileId,
    });
    return response.data;
  },

  /**
   * Send `rating` to manually set a whole number rating, `masterPlayerId` to
   * link a record, or `noRating` to record that there is nothing to link.
   * `confirmReassign` is required when the player already has a rating.
   *
   * `sigma` rides along with any of them: it belongs to the player rather than
   * to the rating, so it is just as valid on a player starting unrated. Send an
   * empty string to clear it; omit it to leave it untouched.
   */
  assignRating: async (
    childId: string,
    payload: { sigma?: string } & (
      | { rating: number; confirmReassign?: boolean }
      | { masterPlayerId: string; confirmReassign?: boolean }
      | { noRating: true; confirmReassign?: boolean }
    )
  ): Promise<{ message: string }> => {
    const response = await axiosInstance.patch(
      `/player/children/${childId}/rating`,
      payload
    );
    return response.data;
  },
};
