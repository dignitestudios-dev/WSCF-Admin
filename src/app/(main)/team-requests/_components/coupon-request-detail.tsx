'use client';

import { AccountAccessButton } from '@/features/users/components/account-access-button';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, TicketPercent, X } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { userAccountHref } from '@/features/players/routes';
import { useAssignableCoupons, useCouponDecision, useCouponRequest } from '@/features/team-requests/hooks/use-coupon-requests';
import type { CouponRequest } from '@/features/team-requests/services/coupon-request.service';
import { BackButton, COUPON_STATUS, Fields, formatDateTime } from './shared';

const field =
  'w-full rounded-md border border-gray-300 p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]';

export default function CouponRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: request, isLoading } = useCouponRequest(id);

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-4 pb-12 font-poppins">
        <BackButton />
        {isLoading ? (
          <Skeleton className="h-[240px] w-full rounded-[24px]" />
        ) : request ? (
          <RequestDetails request={request} />
        ) : (
          <EmptyState icon={TicketPercent} title="Request not found" description="It may have been removed." />
        )}
      </div>
    </PageTransition>
  );
}

function RequestDetails({ request }: { request: CouponRequest }) {
  const [pending, setPending] = useState<{ request: CouponRequest; decision: 'issue' | 'decline' } | null>(null);
  const [couponId, setCouponId] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [code, setCode] = useState('');
  const [reason, setReason] = useState('');

  const issuing = pending?.decision === 'issue';
  const { data: coupons = [] } = useAssignableCoupons(issuing);
  const { mutate: decide, isPending } = useCouponDecision();

  const creating = issuing && !couponId;
  const invalid = pending?.decision === 'decline'
    ? reason.trim().length < 3
    : creating && (!organizationName.trim() || (code !== '' && !/^[A-Za-z0-9]{6}$/.test(code)));

  const open = (request: CouponRequest, decision: 'issue' | 'decline') => {
    setPending({ request, decision });
    setCouponId('');
    setCode('');
    setReason('');
    setOrganizationName(request.team?.name || request.team?.label || '');
  };

  const confirm = () => {
    if (!pending) return;
    decide(
      {
        id: pending.request._id,
        decision: pending.decision,
        ...(pending.decision === 'decline'
          ? { reason: reason.trim() }
          : couponId
            ? { couponId }
            : { organizationName: organizationName.trim(), ...(code ? { code } : {}) }),
      },
      { onSuccess: () => setPending(null) },
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-[30px] font-bold leading-[40px] text-[#083F92] [overflow-wrap:anywhere]">
          {request.team?.label ?? 'Removed team'}
        </h1>
        {COUPON_STATUS[request.status]}
      </div>

      <section className="flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm">
        {/* Only what exists at this stage; no rows of dashes. */}
        <Fields
          rows={([
            [
              'Team',
              request.team && (
                <Link key="team" href={`/teams/${request.team._id}`} className="text-[#083F92] underline">
                  {request.team.label}
                </Link>
              ),
            ],
            [
              'Coach',
              request.coach ? (
                <Link key="coach" href={userAccountHref(request.coach._id)} className="text-[#083F92] underline">
                  {request.coach.name}
                </Link>
              ) : (
                'Removed account'
              ),
            ],
            ['Coach email', request.coach?.email],
            ['Requested', formatDateTime(request.createdAt)],
            ['Decided by', request.decidedByName],
            ['Decided on', request.decidedAt && formatDateTime(request.decidedAt)],
            ['Reason', request.reason],
            [
              'Coupon code',
              request.coupon && (
                <Link key="coupon" href={`/coupons/${request.coupon._id}`} className="font-mono text-[#083F92] underline">
                  {request.coupon.code}
                </Link>
              ),
            ],
            ['Organization on the code', request.coupon?.organizationName],
          ] as [string, React.ReactNode][]).filter(([, value]) => value)}
        />
        {request.coach && (
          <AccountAccessButton
            userId={request.coach._id}
            name={request.coach.name}
            suspended={request.coach.status === 'inactive'}
          />
        )}
        {request.status === 'requested' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => open(request, 'issue')}
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#083F92] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90"
            >
              <Check className="h-4 w-4" /> Issue code
            </button>
            <button
              type="button"
              onClick={() => open(request, 'decline')}
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#CE2D32]/10 px-4 py-2 text-[13px] font-semibold text-[#CE2D32]"
            >
              <X className="h-4 w-4" /> Decline
            </button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(isOpen) => !isOpen && setPending(null)}
        title={issuing ? 'Issue a coupon code' : 'Decline request'}
        description={
          issuing
            ? `The code will work only for players on ${pending?.request.team?.label ?? 'this team'}. The coach will be emailed.`
            : 'The coach will be emailed your reason.'
        }
        confirmText={issuing ? 'Issue code' : 'Decline'}
        loadingText="Saving..."
        tone={issuing ? 'primary' : 'danger'}
        icon={issuing ? Check : X}
        isLoading={isPending}
        confirmDisabled={invalid}
        onConfirm={confirm}
      >
        <div className="mt-4 flex w-full flex-col gap-3 text-left">
          {issuing ? (
            <>
              <label className="text-sm font-medium text-gray-700">
                Code
                <select className={`mt-1 ${field}`} value={couponId} onChange={(event) => setCouponId(event.target.value)}>
                  <option value="">Create a new code</option>
                  {coupons.map((coupon) => (
                    <option key={coupon._id} value={coupon._id}>
                      {coupon.code} — {coupon.organizationName} (
                      {coupon.teamCount === 0 ? 'open to everyone' : coupon.teamCount === 1 ? '1 team' : `${coupon.teamCount} teams`})
                    </option>
                  ))}
                </select>
              </label>
              {creating && (
                <>
                  <label className="text-sm font-medium text-gray-700">
                    Organization name *
                    <input className={`mt-1 ${field}`} maxLength={100} value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} />
                  </label>
                  <label className="text-sm font-medium text-gray-700">
                    Code (optional)
                    <input className={`mt-1 ${field}`} maxLength={6} placeholder="Leave empty to generate" value={code} onChange={(event) => setCode(event.target.value)} />
                  </label>
                </>
              )}
            </>
          ) : (
            <label className="text-sm font-medium text-gray-700">
              Reason *
              <textarea className={`mt-1 min-h-[100px] resize-none ${field}`} maxLength={500} placeholder="The coach sees this..." value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
}
