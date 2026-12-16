'use client';

import { TicketPercent } from 'lucide-react';
import { useCouponRequests } from '@/features/team-requests/hooks/use-coupon-requests';
import type { CouponRequest, CouponRequestStatus } from '@/features/team-requests/services/coupon-request.service';
import { RequestsTable, type Column } from './requests-table';
import { COUPON_STATUS, formatDate } from './shared';
import { StatusTabs } from './status-tabs';

const TABS: { value: CouponRequestStatus; label: string }[] = [
  { value: 'requested', label: 'Waiting' },
  { value: 'issued', label: 'Issued' },
  { value: 'declined', label: 'Declined' },
];

const COLUMNS: Column<CouponRequest>[] = [
  { header: 'Team', cell: (r) => <span className="font-semibold text-[#181818]">{r.team?.label ?? 'Removed team'}</span> },
  { header: 'Coach', cell: (r) => r.coach?.name ?? 'Removed account' },
  { header: 'Requested', cell: (r) => formatDate(r.createdAt) },
  { header: 'Code', cell: (r) => <span className="font-mono font-semibold text-[#083F92]">{r.coupon?.code ?? '—'}</span> },
  { header: 'Status', cell: (r) => COUPON_STATUS[r.status] },
];

export default function CouponRequests({
  status,
  onStatusChange,
}: {
  status: CouponRequestStatus;
  onStatusChange: (status: CouponRequestStatus) => void;
}) {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useCouponRequests(status);

  return (
    <>
      <StatusTabs tabs={TABS} value={status} onChange={onStatusChange} />
      <RequestsTable
        columns={COLUMNS}
        rows={data?.pages.flatMap((page) => page.data.requests) ?? []}
        hrefOf={(request) => `/team-requests/coupons/${request._id}`}
        isLoading={isLoading}
        isError={isError}
        emptyIcon={TicketPercent}
        emptyText="Coupon code requests from coaches appear here."
        hasNextPage={Boolean(hasNextPage)}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
      />
    </>
  );
}
