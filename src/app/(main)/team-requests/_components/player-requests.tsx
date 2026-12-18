'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { usePlayerTeamDecision, usePlayerTeamRequests } from '@/features/team-requests/hooks/use-player-team-requests';
import type {
  PlayerTeamRequest,
  PlayerTeamRequestStatus,
} from '@/features/team-requests/services/player-team-request.service';
import { RequestsTable, type Column } from './requests-table';
import { formatDate } from './shared';
import { StatusTabs } from './status-tabs';

const TABS: { value: PlayerTeamRequestStatus; label: string }[] = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

type Action = { request: PlayerTeamRequest; decision: 'approve' | 'reject' };

export default function PlayerRequests({
  status,
  onStatusChange,
}: {
  status: PlayerTeamRequestStatus;
  onStatusChange: (status: PlayerTeamRequestStatus) => void;
}) {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = usePlayerTeamRequests(status);
  const decide = usePlayerTeamDecision();
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState('');

  const close = () => {
    setAction(null);
    setReason('');
  };

  const confirm = () => {
    if (!action) return;
    decide.mutate(
      { id: action.request._id, decision: action.decision, reason: action.decision === 'reject' ? reason.trim() : undefined },
      { onSettled: close }
    );
  };

  const columns: Column<PlayerTeamRequest>[] = [
    {
      header: 'Player',
      cell: (r) => (
        <span className="font-semibold text-[#181818]">
          {r.playerName}
          {r.grade !== null && <span className="ml-1 font-normal text-[#8C8C8C]">· Grade {r.grade === 0 ? 'K' : r.grade}</span>}
        </span>
      ),
    },
    { header: 'Team asked for', cell: (r) => r.teamLabel },
    { header: 'Parent', cell: (r) => (r.parentEmail ? `${r.parentName} (${r.parentEmail})` : r.parentName) },
    { header: 'Updated', cell: (r) => formatDate(r.updatedAt) },
    {
      header: status === 'rejected' ? 'Reason' : 'Action',
      cell: (r) =>
        status === 'pending' ? (
          <span className="flex gap-2">
            <button
              type="button"
              onClick={() => setAction({ request: r, decision: 'approve' })}
              className="cursor-pointer rounded-full bg-[#083F92] px-4 py-1.5 text-[12px] font-semibold text-white"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => setAction({ request: r, decision: 'reject' })}
              className="cursor-pointer rounded-full border border-[#B42318] px-4 py-1.5 text-[12px] font-semibold text-[#B42318]"
            >
              Reject
            </button>
          </span>
        ) : status === 'rejected' ? (
          (r.reason ?? '—')
        ) : (
          (r.decidedByName ?? '—')
        ),
    },
  ];

  return (
    <>
      <StatusTabs tabs={TABS} value={status} onChange={onStatusChange} />
      <RequestsTable
        columns={columns}
        rows={data?.pages.flatMap((page) => page.data.requests) ?? []}
        isLoading={isLoading}
        isError={isError}
        emptyIcon={Users}
        emptyText="When a parent asks for their child to join a team, it appears here."
        hasNextPage={Boolean(hasNextPage)}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
      />

      <ConfirmDialog
        open={Boolean(action)}
        onOpenChange={(open) => !open && close()}
        tone={action?.decision === 'approve' ? 'primary' : 'danger'}
        title={action?.decision === 'approve' ? 'Add this player to the team?' : 'Reject this request?'}
        description={
          action
            ? action.decision === 'approve'
              ? `${action.request.playerName} will join ${action.request.teamLabel}, and the parent is told.`
              : `${action.request.playerName} stays without a team. The parent sees your reason and can ask again.`
            : ''
        }
        confirmText={action?.decision === 'approve' ? 'Approve' : 'Reject'}
        isLoading={decide.isPending}
        confirmDisabled={action?.decision === 'reject' && reason.trim().length < 3}
        onConfirm={confirm}
      >
        {action?.decision === 'reject' && (
          <textarea
            className="mt-1 min-h-[90px] w-full resize-none rounded-[12px] border border-[#DADADA] p-3 text-[14px]"
            maxLength={500}
            placeholder="The parent sees this..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        )}
      </ConfirmDialog>
    </>
  );
}
