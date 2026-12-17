'use client';

import { AccountAccessButton } from '@/features/users/components/account-access-button';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, ClipboardList, X } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { userAccountHref } from '@/features/players/routes';
import { useTeamDecision, useTeamRequest } from '@/features/team-requests/hooks/use-team-requests';
import type { RequestStep, StepStatus, TeamRequest } from '@/features/team-requests/services/team-request.service';
import { BackButton, Fields, isResubmitted, formatDateTime, requestType, StatusBadge, teamName } from './shared';

const STEP_TONES = { pending: 'waiting', approved: 'done', rejected: 'refused' } as const;

const EVENT_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  resubmitted: 'Resubmitted',
  claim_approved: 'Claim approved',
  claim_rejected: 'Claim rejected',
  team_approved: 'Team approved',
  team_rejected: 'Team rejected',
  closed: 'Closed',
};

interface Pending {
  request: TeamRequest;
  step: RequestStep;
  decision: 'approve' | 'reject';
}

function Step({
  number,
  title,
  status,
  actionable,
  blockedNote,
  onDecide,
}: {
  number: number;
  title: string;
  status: StepStatus;
  actionable: boolean;
  blockedNote?: string;
  onDecide: (decision: 'approve' | 'reject') => void;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3 rounded-[12px] border border-[#DADADA] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-semibold text-[#181818]">
          {number}. {title}
        </span>
        <StatusBadge tone={STEP_TONES[status]}>
          <span className="capitalize">{status}</span>
        </StatusBadge>
      </div>
      {actionable ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onDecide('approve')}
            className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#083F92] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90"
          >
            <Check className="h-4 w-4" /> Approve
          </button>
          <button
            type="button"
            onClick={() => onDecide('reject')}
            className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#CE2D32]/10 px-4 py-2 text-[13px] font-semibold text-[#CE2D32] hover:bg-[#CE2D32]/15"
          >
            <X className="h-4 w-4" /> Reject
          </button>
        </div>
      ) : (
        blockedNote && <p className="m-0 text-[12px] text-[#8C8C8C]">{blockedNote}</p>
      )}
    </div>
  );
}

const card = 'flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm';
const heading = 'm-0 text-[18px] font-semibold text-[#181818]';

export default function TeamRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: request, isLoading } = useTeamRequest(id);

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-4 pb-12 font-poppins">
        <BackButton />
        {isLoading ? (
          <Skeleton className="h-[320px] w-full rounded-[24px]" />
        ) : request ? (
          <RequestDetails request={request} />
        ) : (
          <EmptyState icon={ClipboardList} title="Request not found" description="It may have been removed." />
        )}
      </div>
    </PageTransition>
  );
}

function RequestDetails({ request }: { request: TeamRequest }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [reason, setReason] = useState('');
  // Starts as the code an older request carries, until the admin types one.
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const code = typedCode ?? request.details.code ?? '';
  const { mutate: decide, isPending } = useTeamDecision();
  const open = request.claimStatus !== 'rejected';

  const rejecting = pending?.decision === 'reject';
  // Approving a team cannot be taken back here, so it says what will be created.
  const approvingTeam = pending?.step === 'team' && !rejecting;
  const newTeam = pending?.request.type === 'create';
  const needsCode = approvingTeam && newTeam;
  const badCode = needsCode && !/^[A-Za-z0-9]{6}$/.test(code);

  const close = () => {
    setPending(null);
    setReason('');
    setTypedCode(null);
  };

  const confirm = () => {
    if (!pending) return;
    decide(
      {
        id: pending.request._id,
        step: pending.step,
        decision: pending.decision,
        ...(rejecting ? { reason: reason.trim() } : {}),
        ...(needsCode ? { code } : {}),
      },
      { onSuccess: close },
    );
  };

  const what = pending?.step === 'claim' ? 'claim' : 'team';

  return (
    <>
      <div className="min-w-0">
        <h1 className="m-0 text-[30px] font-bold leading-[40px] text-[#083F92] [overflow-wrap:anywhere]">{teamName(request)}</h1>
        <p className="m-0 text-[13px] text-[#636363]">
          {isResubmitted(request) && 'Resubmitted · '}
          {requestType(request)} · submitted {formatDateTime(request.createdAt)}
        </p>
      </div>

      <section className={card}>
        <h2 className={heading}>Coach</h2>
        <Fields
          rows={[
            [
              'Name',
              request.coach ? (
                <Link key="coach" href={userAccountHref(request.coach._id)} className="text-[#083F92] underline">
                  {request.coach.name}
                </Link>
              ) : (
                'Removed account'
              ),
            ],
            ['Email', request.coach?.email],
            ['Phone', request.coach?.phone],
            ['Club', request.coach?.clubName],
            ["Coach's notes", request.notes],
          ]}
        />
        {request.coach && (
          <AccountAccessButton
            userId={request.coach._id}
            name={request.coach.name}
            suspended={request.coach.status === 'inactive'}
          />
        )}
      </section>

      <section className={card}>
        <h2 className={heading}>Team</h2>
        <Fields
          rows={[
            [
              'Team',
              request.team ? (
                <Link key="team" href={`/teams/${request.team._id}`} className="text-[#083F92] underline">
                  {request.team.label}
                </Link>
              ) : (
                request.details.name
              ),
            ],
            ...(request.details.code ? [['Team code', request.details.code] as [string, React.ReactNode]] : []),
            ['Sponsoring organization', request.details.sponsor],
            ['Meeting times', request.details.meetingTimes],
            ['Meeting address', request.details.meetingAddress],
            ['Players chosen at signup', request.pickedPlayers.join(', ')],
          ]}
        />
      </section>

      {request.claimStatus === 'pending' && (request.otherClaims?.length ?? 0) > 0 && (
        <section className={card}>
          <h2 className={heading}>Other claims on this team</h2>
          <p className="m-0 text-[13px] text-[#636363]">
            Compare them before deciding. Approving one claim rejects the others and emails those coaches.
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {request.otherClaims?.map((claim) => (
              <li key={claim._id}>
                <Link href={`/team-requests/${claim._id}`} className="text-[14px] font-medium text-[#083F92] underline">
                  {claim.coachName}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className={heading}>Decision</h2>
        <div className="flex flex-col gap-3 md:flex-row">
          {/* A new team has no claim to decide, only the team itself. */}
          {request.type === 'claim' && (
            <Step
              number={1}
              title="Coach's claim"
              status={request.claimStatus}
              actionable={open && request.claimStatus === 'pending'}
              onDecide={(decision) => setPending({ request, step: 'claim', decision })}
            />
          )}
          <Step
            number={request.type === 'claim' ? 2 : 1}
            title="Team approval"
            status={request.teamStatus}
            actionable={request.claimStatus === 'approved' && request.teamStatus === 'pending'}
            blockedNote={request.claimStatus === 'pending' ? 'Decide the claim first.' : undefined}
            onDecide={(decision) => setPending({ request, step: 'team', decision })}
          />
        </div>
      </section>

      <section className={card}>
        <h2 className={heading}>Timeline</h2>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {request.timeline.map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="border-l-2 border-[#083F92]/30 pl-3 text-[13px] text-[#181818]">
              <span className="font-semibold">{EVENT_LABELS[entry.type] ?? entry.type}</span>
              <span className="text-[#636363]">
                {' '}
                by {entry.byName || entry.byRole} · {formatDateTime(entry.at)}
              </span>
              {entry.reason && <span className="block [overflow-wrap:anywhere]">{entry.reason}</span>}
            </li>
          ))}
        </ol>
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => !open && close()}
        title={`${rejecting ? 'Reject' : 'Approve'} ${what}`}
        description={
          pending
            ? `${rejecting ? 'Reject' : 'Approve'} the ${what} for ${teamName(pending.request)}? The coach will be emailed.${
                !rejecting && pending.step === 'claim' && (pending.request.otherClaims?.length ?? 0) > 0
                  ? ` The other ${(pending.request.otherClaims?.length ?? 0) === 1 ? 'claim' : `${(pending.request.otherClaims?.length ?? 0)} claims`} on this team will be rejected.`
                  : ''
              }`
            : ''
        }
        confirmText={rejecting ? 'Reject' : 'Approve'}
        loadingText="Saving..."
        tone={rejecting ? 'danger' : 'primary'}
        icon={rejecting ? X : Check}
        isLoading={isPending}
        confirmDisabled={(rejecting && reason.trim().length < 3) || badCode}
        onConfirm={confirm}
      >
        {rejecting && (
          <div className="mt-4 w-full text-left">
            <label className="mb-1 block text-sm font-medium text-gray-700">Reason *</label>
            <textarea
              className="min-h-[100px] w-full resize-none rounded-md border border-gray-300 p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]"
              placeholder="The coach sees this..."
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        )}
        {approvingTeam && (
          <div className="mt-4 flex w-full flex-col gap-3 text-left">
            <div className="rounded-md border border-[#083F92]/20 bg-[#083F92]/5 p-3">
              <p className="m-0 text-xs text-[#636363]">Team name</p>
              <p className="m-0 text-xl font-bold text-[#083F92] [overflow-wrap:anywhere]">{teamName(pending.request)}</p>
            </div>
            {needsCode && (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Team code *</span>
                <input
                  className="h-11 w-full rounded-md border border-gray-300 px-3 font-mono text-base tracking-wide focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]"
                  maxLength={6}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="e.g. HAFAmi"
                  value={code}
                  onChange={(event) => setTypedCode(event.target.value.trim())}
                />
                <span className="mt-1 block text-xs text-[#636363]">Exactly 6 letters or digits, as WinTD shows it. Capital letters are kept.</span>
              </label>
            )}
            <p className="m-0 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              {newTeam
                ? 'Check the name, code and details first. The team is created with them and the coach can register players. If anything is wrong, reject it with the reason instead.'
                : 'Check the details first. The coach takes over this team and can register players. If anything is wrong, reject it with the reason instead.'}
            </p>
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}
