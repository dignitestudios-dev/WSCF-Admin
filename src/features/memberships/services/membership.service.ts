import { axiosInstance } from '@/lib/axios';

/** One member: a child's membership with the player's basics. */
export interface MembershipUser {
  _id: string;
  /** The player: what profile links and notifications use. */
  playerProfileId: string;
  /** The parent account that pays. */
  userId: string | null;
  name: string;
  parentName: string;
  email: string;
  membershipId: string;
  grade: string | null;
  rating: number;
  ratingStatus: 'pending' | 'assigned' | 'unrated';
  playerStatus: 'active' | 'inactive';
  team: { _id: string; name: string } | null;
  purchaseDate: string;
  /** Admin-only: how this period was paid. */
  paymentSource?: 'paypal' | 'coupon';
  organization?: { _id: string; name: string } | null;
  status: string;
}

export type MembershipStatusFilter = 'active' | 'expired';

export interface MembershipsResponse {
  success: boolean;
  message: string;
  data: MembershipUser[];
  pagination: {
    itemsPerPage: number;
    currentPage: number;
    totalItems: number;
    totalPages: number;
  };
}

export const membershipService = {
  getMemberships: async (
    page: number,
    limit: number,
    search: string,
    status?: MembershipStatusFilter
  ): Promise<MembershipsResponse> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(status && { status }),
    });
    const { data } = await axiosInstance.get<MembershipsResponse>(`/membership/admin/all?${params}`);
    return data;
  },
  exportMemberships: async (): Promise<Blob> => {
    const response = await axiosInstance.get('/membership/admin/export', {
      responseType: 'blob'
    });
    return response.data;
  },
};
