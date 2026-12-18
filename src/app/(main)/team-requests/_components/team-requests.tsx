'use client';

import { PageTransition } from '@/components/animations/page-transition';
import type { CouponRequestStatus } from '@/features/team-requests/services/coupon-request.service';
import type { TeamRequestFilter } from '@/features/team-requests/services/team-request.service';
import { useListParams } from '@/hooks/use-list-params';
import {
  usePendingCouponRequestCount,
  usePendingPlayerTeamRequestCount,
  usePendingTeamRequestCount,
} from '@/features/team-requests/hooks/use-pending-request-counts';
import CouponRequests from './coupon-requests';
import PlayerRequests from './player-requests';
import type { PlayerTeamRequestStatus } from '@/features/team-requests/services/player-team-request.service';
import TeamApprovals from './team-approvals';

const SECTIONS = [
  { value: 'teams', label: 'Teams' },
  { value: 'players', label: 'Players' },
  { value: 'coupons', label: 'Coupon codes' },
] as const;

export default function TeamRequests() {
  // In the address, so coming back from a request returns to the same tab.
  const { getFilter, setFilter, setFilters } = useListParams({ defaultFilters: { section: 'teams' } });
  const section = getFilter('section');
  const status = getFilter('status');
  const setStatus = (value: string) => setFilter('status', value);
  const { data: pendingTeams = 0 } = usePendingTeamRequestCount();
  const { data: pendingCoupons = 0 } = usePendingCouponRequestCount();
  const { data: pendingPlayers = 0 } = usePendingPlayerTeamRequestCount();
  const waiting = { teams: pendingTeams, players: pendingPlayers, coupons: pendingCoupons };

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-4 pb-12 font-poppins">
        <h1 className="m-0 text-[30px] font-bold leading-[40px] text-[#083F92]">Team Requests</h1>

        <div role="tablist" aria-label="Request type" className="flex gap-6 border-b border-[#DADADA]">
          {SECTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={section === item.value}
              onClick={() => setFilters({ section: item.value, status: '' })}
              className={`cursor-pointer border-b-2 pb-2 text-[15px] font-semibold ${
                section === item.value ? 'border-[#083F92] text-[#083F92]' : 'border-transparent text-[#8C8C8C]'
              }`}
            >
              {item.label}
              {waiting[item.value] > 0 && (
                <span className="ml-2 inline-block min-w-[20px] rounded-full bg-[#083F92] px-1.5 text-center text-[12px] font-semibold text-white">
                  {waiting[item.value]}
                </span>
              )}
            </button>
          ))}
        </div>

        {section === 'players' ? (
          <PlayerRequests status={(status || 'pending') as PlayerTeamRequestStatus} onStatusChange={setStatus} />
        ) : section === 'coupons' ? (
          <CouponRequests status={(status || 'requested') as CouponRequestStatus} onStatusChange={setStatus} />
        ) : (
          <TeamApprovals status={(status || 'pending') as TeamRequestFilter} onStatusChange={setStatus} />
        )}
      </div>
    </PageTransition>
  );
}
