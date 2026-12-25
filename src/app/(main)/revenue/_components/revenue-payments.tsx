'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { DeletedBadge } from '@/components/ui/deleted-badge';
import { SearchInput } from '@/components/ui/search-input';
import { Pagination } from '@/components/ui/pagination';
import { toast } from '@/lib/toast';
import { formatMoney } from '@/features/coupons/utils/format';
import { useRevenuePayments } from '@/features/revenue/hooks/use-revenue';
import {
  revenueService,
  type RevenueFilters,
  type RevenuePayment,
  type RevenueSource,
  type RevenueStatus,
} from '@/features/revenue/services/revenue.service';
import { RevenueTable, type Column } from './revenue-table';

const PAGE_SIZE = 20;

const SOURCES: Record<RevenueSource, string> = {
  paypal: 'Online (PayPal)',
  coupon: 'Coupon',
  onsite: 'Pay on-site',
};

const STATUSES: Record<RevenueStatus, { label: string; tone: string }> = {
  received: { label: 'Received', tone: 'bg-[#E7F6EC] text-[#036B26]' },
  unbilled: { label: 'Not billed yet', tone: 'bg-[#FFF4E5] text-[#B54708]' },
  invoiced: { label: 'Invoiced', tone: 'bg-[#E8F0FE] text-[#083F92]' },
  due_at_venue: { label: 'Pay at venue', tone: 'bg-[#F4F4F4] text-[#565656]' },
  refunded: { label: 'Refunded', tone: 'bg-[#FDECEA] text-[#B42318]' },
  held: { label: 'On hold at PayPal', tone: 'bg-[#FDECEA] text-[#B42318]' },
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const COLUMNS: Column<RevenuePayment>[] = [
  { header: 'Date', cell: (p) => dateFormat.format(new Date(p.date)) },
  {
    header: 'Player / Parent or Coach',
    cell: (p) => (
      <>
        <div className="font-semibold">{p.player || '—'}</div>
        <div className="text-[12px] text-[#636363]">
          {[p.parent, p.parentEmail].filter(Boolean).join(' · ')}
          {p.parentDeletedAt && <DeletedBadge className="ml-1.5" at={p.parentDeletedAt} accountId={p.parentId} />}
        </div>
      </>
    ),
  },
  {
    header: 'For',
    cell: (p) =>
      p.category === 'membership' ? 'Membership' : p.tournament || 'Tournament',
  },
  {
    header: 'Method',
    cell: (p) => (
      <>
        <div>{SOURCES[p.source]}</div>
        <div className="text-[12px] text-[#636363]">
          {[p.organization, p.couponCode, p.reference].filter(Boolean).join(' · ')}
        </div>
      </>
    ),
  },
  {
    header: 'Status',
    cell: (p) => (
      <span
        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUSES[p.status].tone}`}
      >
        {STATUSES[p.status].label}
      </span>
    ),
  },
  { header: 'Amount', numeric: true, cell: (p) => formatMoney(p.amount) },
];

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [value: string, label: string][];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-[44px] cursor-pointer rounded-full border border-[#083F92] bg-white px-4 font-poppins text-[13px] text-[#151515]"
    >
      <option value="">{label}: All</option>
      {options.map(([optionValue, optionLabel]) => (
        <option key={optionValue} value={optionValue}>
          {optionLabel}
        </option>
      ))}
    </select>
  );
}

export function RevenuePayments({
  filters,
  page,
  onPageChange,
  searchInput,
  onSearchChange,
  onFilterChange,
}: {
  filters: RevenueFilters;
  page: number;
  onPageChange: (page: number) => void;
  searchInput: string;
  onSearchChange: (value: string) => void;
  onFilterChange: (key: string, value: string) => void;
}) {
  const [isExporting, setIsExporting] = useState(false);
  const { data, isLoading, isError } = useRevenuePayments(filters, page, PAGE_SIZE);

  const total = data?.pagination.totalItems ?? 0;

  const exportCsv = async () => {
    try {
      setIsExporting(true);
      const url = window.URL.createObjectURL(
        await revenueService.exportPayments(filters)
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'revenue.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not export the payments. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={searchInput}
          onChangeValue={onSearchChange}
          placeholder="Search name, tournament, reference"
        />
        <FilterSelect
          label="Type"
          value={filters.category ?? ''}
          onChange={(value) => onFilterChange('category', value)}
          options={[
            ['membership', 'Membership'],
            ['tournament', 'Tournament'],
          ]}
        />
        <FilterSelect
          label="Method"
          value={filters.source ?? ''}
          onChange={(value) => onFilterChange('source', value)}
          options={Object.entries(SOURCES)}
        />
        <FilterSelect
          label="Status"
          value={filters.status ?? ''}
          onChange={(value) => onFilterChange('status', value)}
          options={Object.entries(STATUSES).map(([key, { label }]) => [key, label])}
        />
        <button
          type="button"
          onClick={exportCsv}
          disabled={isExporting || total === 0}
          className="flex h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#083F92] px-5 font-poppins text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
        >
          <Download className="h-4 w-4" />
          {isExporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {isError ? (
        <p role="alert" className="font-poppins text-[13px] text-[#B42318]">
          Could not load the payments. Refresh the page to try again.
        </p>
      ) : (
        <>
          <p className="font-poppins text-[12px] text-[#636363]">
            {isLoading ? 'Loading...' : `${total} record${total === 1 ? '' : 's'}`}
          </p>
          <RevenueTable
            columns={COLUMNS}
            rows={data?.data.payments ?? []}
            rowKey={(payment) => payment._id}
            isLoading={isLoading}
          />
          {(data?.pagination.totalPages ?? 1) > 1 && (
            <Pagination
              className="self-center"
              currentPage={page}
              totalPages={data?.pagination.totalPages}
              onPageChange={onPageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
