import { axiosInstance } from '@/lib/axios';

export type CouponRequestStatus = 'requested' | 'issued' | 'declined';

export interface CouponRequest {
  _id: string;
  status: CouponRequestStatus;
  reason: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  createdAt: string;
  team: { _id: string; label: string; name: string | null } | null;
  coach: { _id: string; name: string; email: string; status?: 'active' | 'inactive' } | null;
  coupon: { _id: string; code: string; organizationName: string } | null;
}

export interface CouponDecision {
  id: string;
  decision: 'issue' | 'decline';
  couponId?: string;
  organizationName?: string;
  code?: string;
  reason?: string;
}

export const couponRequestService = {
  list: async (status: CouponRequestStatus, page: number, limit: number) => {
    const response = await axiosInstance.get<{
      data: { requests: CouponRequest[]; pagination: { totalPages: number; totalItems: number } };
    }>('/team-coupon/requests', { params: { status, page, limit } });
    return response.data;
  },
  get: async (id: string) => {
    const response = await axiosInstance.get<{ data: { request: CouponRequest } }>(`/team-coupon/requests/${id}`);
    return response.data.data.request;
  },
  assignable: async () => {
    const response = await axiosInstance.get<{
      data: { coupons: { _id: string; code: string; organizationName: string; teamCount: number }[] };
    }>('/team-coupon/assignable');
    return response.data.data.coupons;
  },
  decide: async ({ id, ...body }: CouponDecision) => {
    const response = await axiosInstance.patch(`/team-coupon/requests/${id}`, body);
    return response.data;
  },
};
