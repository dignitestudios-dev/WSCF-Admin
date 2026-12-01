'use client';

import { PageTransition } from '@/components/animations/page-transition';
import { Skeleton } from '@/components/ui/skeleton';
import { useListParams } from '@/hooks/use-list-params';
import { formatMoney } from '@/features/coupons/utils/format';
import { parseCalendarDate, toCalendarDateString } from '@/lib/calendar-date';
import { useRevenueSummary } from '@/features/revenue/hooks/use-revenue';
import type {
  RevenueGroup,
  RevenueSummary,
} from '@/features/revenue/services/revenue.service';
import { RevenueTable, type Column } from './revenue-table';
import { RevenuePayments } from './revenue-payments';
import { ChartCard, ShareDonut, StackedBars, type BarRow } from './revenue-charts';
import { RevenueTotals } from './revenue-totals';
import { COUPON_STATES, METHODS, splitByMethod } from '@/features/revenue/utils/methods';

const TABS = [
  ['overview', 'Overview'],
  ['tournaments', 'Tournaments'],
  ['organizations', 'Organizations'],
  ['payments', 'All Payments'],
] as const;

/** The quick ranges, worked out from today in Central Time. */
function presets() {
  const today = parseCalendarDate(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date())
  )!;
  const year = today.getFullYear();
  const month = today.getMonth();
  const range = (start: Date, end: Date) => ({
    from: toCalendarDateString(start),
    to: toCalendarDateString(end),
  });

  return [
    { label: 'All time', from: '', to: '' },
    { label: 'This month', ...range(new Date(year, month, 1), today) },
    // Day 0 of a month is the last day of the one before.
    { label: 'Last month', ...range(new Date(year, month - 1, 1), new Date(year, month, 0)) },
    { label: 'This year', ...range(new Date(year, 0, 1), today) },
  ];
}

const monthName = (key: string) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** The money columns every breakdown shares: the three parts, then the total. */
const moneyColumns = <Row extends RevenueGroup>(): Column<Row>[] => [
  ...METHODS.map(
    (method): Column<Row> => ({
      header: method.label,
      numeric: true,
      cell: (r) => formatMoney(splitByMethod(r)[method.key]),
    })
  ),
  {
    header: 'Total',
    numeric: true,
    cell: (r) => <strong>{formatMoney(splitByMethod(r).total)}</strong>,
  },
];

const categoryName = (key: string) => (key === 'membership' ? 'Memberships' : 'Tournaments');

const CATEGORY_COLUMNS: Column<RevenueGroup>[] = [
  { header: 'Type', cell: (r) => categoryName(r.key) },
  ...moneyColumns<RevenueGroup>(),
];

const MONTH_COLUMNS: Column<RevenueGroup>[] = [
  { header: 'Month', cell: (r) => monthName(r.key) },
  ...moneyColumns<RevenueGroup>(),
];

type TournamentRow = RevenueSummary['byTournament'][number];
const TOURNAMENT_COLUMNS: Column<TournamentRow>[] = [
  {
    header: 'Tournament',
    cell: (r) => (
      <>
        <div className="font-semibold">{r.title}</div>
        {r.date && (
          <div className="text-[12px] text-[#636363]">
            {parseCalendarDate(r.date)?.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
        )}
      </>
    ),
  },
  ...moneyColumns<TournamentRow>(),
];

type OrganizationRow = RevenueSummary['byOrganization'][number];
const ORGANIZATION_COLUMNS: Column<OrganizationRow>[] = [
  {
    header: 'Organization',
    cell: (r) => (
      <>
        <div className="font-semibold">{r.name}</div>
        <div className="text-[12px] text-[#636363]">{r.code}</div>
      </>
    ),
  },
  {
    header: 'Times used',
    numeric: true,
    cell: (r) => r.couponPaid.count + r.unbilled.count + r.invoiced.count,
  },
  {
    header: 'Coupon total',
    numeric: true,
    cell: (r) => <strong>{formatMoney(splitByMethod(r).coupon)}</strong>,
  },
  { header: 'Paid to you', numeric: true, cell: (r) => formatMoney(r.couponPaid.amount) },
  { header: 'Not billed yet', numeric: true, cell: (r) => formatMoney(r.unbilled.amount) },
  { header: 'Invoiced, waiting', numeric: true, cell: (r) => formatMoney(r.invoiced.amount) },
];

/** The biggest few as bars; the table underneath lists every one. */
const CHART_LIMIT = 10;
const biggest = (rows: BarRow[], series: readonly { key: string }[]) => {
  const size = (row: BarRow) => series.reduce((n, { key }) => n + Number(row[key]), 0);
  return [...rows].sort((a, b) => size(b) - size(a)).slice(0, CHART_LIMIT);
};

const methodRow = (figures: RevenueGroup, name: string): BarRow => {
  const { online, coupon, onSite } = splitByMethod(figures);
  return { id: figures.key, name, online, coupon, onSite };
};

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="m-0 font-poppins text-[16px] font-semibold text-[#083F92]">{children}</h2>
  );
}

export default function Revenue() {
  const { page, setPage, searchInput, setSearchInput, search, getFilter, setFilter, setFilters } =
    useListParams({ defaultFilters: { tab: 'overview' } });

  const tab = getFilter('tab');
  const from = getFilter('from');
  const to = getFilter('to');
  const isBackwards = Boolean(from && to && from > to);

  const { data, isLoading, isError } = useRevenueSummary({ from, to });
  const summary = data?.data;
  const totals = summary?.totals;

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-4 select-text">
        <h1 className="m-0 font-poppins text-[26px] font-bold leading-[34px] text-[#083F92] sm:text-[34px] sm:leading-[52px]">
          Revenue
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {presets().map((preset) => {
            const isActive = preset.from === from && preset.to === to;
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFilters({ from: preset.from, to: preset.to })}
                className={`h-[40px] cursor-pointer rounded-full px-4 font-poppins text-[13px] font-semibold ${
                  isActive ? 'bg-[#083F92] text-white' : 'bg-[#083F92]/10 text-[#083F92]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {([['From', 'from', from], ['To', 'to', to]] as const).map(([label, key, value]) => (
            <label
              key={key}
              className="flex items-center gap-2 font-poppins text-[13px] text-[#636363]"
            >
              {label}
              <input
                type="date"
                value={value}
                onChange={(event) => setFilter(key, event.target.value)}
                className="h-[40px] rounded-full border border-[#083F92] bg-white px-3 text-[#151515]"
              />
            </label>
          ))}
        </div>

        {isBackwards && (
          <p role="alert" className="m-0 font-poppins text-[13px] text-[#B42318]">
            The &quot;From&quot; date is after the &quot;To&quot; date, so nothing can match.
          </p>
        )}
        {isError && (
          <p role="alert" className="m-0 font-poppins text-[13px] text-[#B42318]">
            Could not load the revenue figures. Refresh the page to try again.
          </p>
        )}

        {!isError && <RevenueTotals figures={isLoading ? undefined : totals} />}

        <div role="tablist" className="flex w-fit max-w-full flex-wrap gap-1 rounded-[24px] bg-[#083F92]/10 p-1">
          {TABS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setFilter('tab', value)}
              className={`cursor-pointer rounded-full px-4 py-2 font-poppins text-[13px] font-semibold ${
                tab === value ? 'bg-[#083F92] text-white' : 'text-[#083F92]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'payments' ? (
          <RevenuePayments
            filters={{
              from,
              to,
              search,
              source: getFilter('source'),
              category: getFilter('category'),
              status: getFilter('status'),
            }}
            page={page}
            onPageChange={setPage}
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            onFilterChange={setFilter}
          />
        ) : isError ? null : !summary ? (
          <Skeleton className="h-[300px] w-full rounded-[16px]" />
        ) : tab === 'tournaments' ? (
          <>
            <ChartCard
              title="Top tournaments"
              hint={`Up to ${CHART_LIMIT}, biggest first. The table lists every one.`}
              legend={METHODS}
            >
              <StackedBars
                horizontal
                series={METHODS}
                rows={biggest(
                  summary.byTournament.map((r) => methodRow(r, r.title)),
                  METHODS
                )}
              />
            </ChartCard>
            <RevenueTable
              columns={TOURNAMENT_COLUMNS}
              rows={summary.byTournament}
              rowKey={(r) => r.key}
              isLoading={false}
            />
          </>
        ) : tab === 'organizations' ? (
          <>
            <ChartCard
              title="Coupon money by organization"
              hint={`Up to ${CHART_LIMIT}, biggest first. The table lists every one.`}
              legend={COUPON_STATES}
            >
              <StackedBars
                horizontal
                series={COUPON_STATES}
                rows={biggest(
                  summary.byOrganization.map((r) => ({
                    id: r.key,
                    name: r.name,
                    paid: splitByMethod(r).couponPaid,
                    owed: splitByMethod(r).couponOwed,
                  })),
                  COUPON_STATES
                )}
              />
            </ChartCard>
            <RevenueTable
              columns={ORGANIZATION_COLUMNS}
              rows={summary.byOrganization}
              rowKey={(r) => r.key}
              isLoading={false}
            />
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <ChartCard title="How people paid" hint="Each method's share of the total">
                <ShareDonut
                  slices={METHODS.map((method) => ({
                    ...method,
                    amount: splitByMethod(summary.totals)[method.key],
                  }))}
                />
              </ChartCard>
              <ChartCard title="Memberships and tournaments" legend={METHODS}>
                <StackedBars
                  horizontal
                  series={METHODS}
                  rows={summary.byCategory.map((r) => methodRow(r, categoryName(r.key)))}
                />
              </ChartCard>
            </div>
            <ChartCard title="Month by month" legend={METHODS}>
              <StackedBars
                series={METHODS}
                // The table reads newest first; a time axis reads left to right.
                rows={[...summary.byMonth].reverse().map((r) => methodRow(r, monthName(r.key)))}
              />
            </ChartCard>
            <SectionTitle>By type</SectionTitle>
            <RevenueTable
              columns={CATEGORY_COLUMNS}
              rows={summary.byCategory}
              rowKey={(r) => r.key}
              isLoading={false}
            />
            <SectionTitle>By month</SectionTitle>
            <RevenueTable
              columns={MONTH_COLUMNS}
              rows={summary.byMonth}
              rowKey={(r) => r.key}
              isLoading={false}
            />
          </>
        )}

        <p className="m-0 font-poppins text-[12px] leading-5 text-[#636363]">
          Amounts are before PayPal&apos;s fees. Dates are Central Time; an organization&apos;s
          payment counts on the day it was marked paid. &quot;Pay on-site&quot; is estimated from
          each tournament&apos;s entry fee, because on-site payments are not recorded in the system.
          Unfinished and failed checkouts are not included.
        </p>
      </div>
    </PageTransition>
  );
}
