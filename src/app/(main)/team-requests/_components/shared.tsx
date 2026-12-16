'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import type { TeamRequest } from '@/features/team-requests/services/team-request.service';

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const teamName = (request: TeamRequest) => request.team?.label ?? request.details.name ?? 'Unnamed team';

export const requestType = (request: TeamRequest) =>
  request.type === 'claim' ? 'Claim of an existing team' : 'New team';

const TONES = {
  waiting: 'bg-amber-50 text-amber-800',
  done: 'bg-emerald-50 text-emerald-700',
  refused: 'bg-[#CE2D32]/10 text-[#CE2D32]',
};

export function StatusBadge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      // Back, not a fixed link: the list keeps the tab you came from in its address.
      onClick={() => router.back()}
      className="flex w-fit cursor-pointer items-center gap-1.5 text-[#083F92] transition-opacity hover:opacity-80"
    >
      <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
      <span className="text-[18px] font-medium leading-[27px]">Back</span>
    </button>
  );
}

export function Fields({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="m-0 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[12px] text-[#8C8C8C]">{label}</dt>
          <dd className="m-0 select-text text-[14px] font-medium text-[#181818] [overflow-wrap:anywhere]">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export const COUPON_STATUS = {
  requested: <StatusBadge tone="waiting">Waiting</StatusBadge>,
  issued: <StatusBadge tone="done">Issued</StatusBadge>,
  declined: <StatusBadge tone="refused">Declined</StatusBadge>,
};

/** Waiting again after a rejection. The timeline is newest first. */
export function isResubmitted({ claimStatus, teamStatus, timeline }: TeamRequest) {
  const waiting = claimStatus === 'pending' || (claimStatus === 'approved' && teamStatus === 'pending');
  const last = timeline.find((entry) => entry.type !== 'submitted' && entry.type !== 'resubmitted');
  return waiting && (last?.type === 'claim_rejected' || last?.type === 'team_rejected');
}
