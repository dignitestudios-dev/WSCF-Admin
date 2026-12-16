'use client';

import { PageTransition } from '@/components/animations/page-transition';
import type { CouponRequestStatus } from '@/features/team-requests/services/coupon-request.service';
import type { TeamRequestFilter } from '@/features/team-requests/services/team-request.service';
import { useListParams } from '@/hooks/use-list-params';
import CouponRequests from './coupon-requests';
import TeamApprovals from './team-approvals';

const SECTIONS = [
  { value: 'teams', label: 'Teams' },
  { value: 'coupons', label: 'Coupon codes' },
] as const;

export default function TeamRequests() {
  // In the address, so coming back from a request returns to the same tab.
  const { getFilter, setFilter, setFilters } = useListParams({ defaultFilters: { section: 'teams' } });
  const section = getFilter('section');
  const status = getFilter('status');
  const setStatus = (value: string) => setFilter('status', value);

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
            </button>
          ))}
        </div>

        {section === 'coupons' ? (
          <CouponRequests status={(status || 'requested') as CouponRequestStatus} onStatusChange={setStatus} />
        ) : (
          <TeamApprovals status={(status || 'pending') as TeamRequestFilter} onStatusChange={setStatus} />
        )}
      </div>
    </PageTransition>
  );
}
