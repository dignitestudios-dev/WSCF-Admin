'use client';

import { ClipboardList } from 'lucide-react';
import { useTeamRequests } from '@/features/team-requests/hooks/use-team-requests';
import type { TeamRequest, TeamRequestFilter } from '@/features/team-requests/services/team-request.service';
import { RequestsTable, type Column } from './requests-table';
import { formatDate, requestType, StatusBadge, teamName } from './shared';
import { StatusTabs } from './status-tabs';

const TABS: { value: TeamRequestFilter; label: string }[] = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

/** Which of the two decisions the request is waiting on, or how it ended. */
function statusOf({ claimStatus, teamStatus }: TeamRequest) {
  if (claimStatus === 'rejected') return <StatusBadge tone="refused">Claim rejected</StatusBadge>;
  if (claimStatus === 'pending') return <StatusBadge tone="waiting">Claim waiting</StatusBadge>;
  if (teamStatus === 'rejected') return <StatusBadge tone="refused">Team rejected</StatusBadge>;
  if (teamStatus === 'pending') return <StatusBadge tone="waiting">Team waiting</StatusBadge>;
  return <StatusBadge tone="done">Approved</StatusBadge>;
}

const COLUMNS: Column<TeamRequest>[] = [
  { header: 'Team', cell: (r) => <span className="font-semibold text-[#181818]">{teamName(r)}</span> },
  { header: 'Type', cell: requestType },
  { header: 'Coach', cell: (r) => r.coach?.name ?? 'Removed account' },
  { header: 'Submitted', cell: (r) => formatDate(r.createdAt) },
  { header: 'Status', cell: statusOf },
];

export default function TeamApprovals({
  status,
  onStatusChange,
}: {
  status: TeamRequestFilter;
  onStatusChange: (status: TeamRequestFilter) => void;
}) {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useTeamRequests(status);

  return (
    <>
      <StatusTabs tabs={TABS} value={status} onChange={onStatusChange} />
      <RequestsTable
        columns={COLUMNS}
        rows={data?.pages.flatMap((page) => page.data.requests) ?? []}
        hrefOf={(request) => `/team-requests/${request._id}`}
        isLoading={isLoading}
        isError={isError}
        emptyIcon={ClipboardList}
        emptyText="Coach claims and new teams appear here."
        hasNextPage={Boolean(hasNextPage)}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
      />
    </>
  );
}
