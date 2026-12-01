'use client';

import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoney } from '@/features/coupons/utils/format';

export interface Series {
  key: string;
  label: string;
  color: string;
}

/** A row of a bar chart: a name and one amount per series. */
export type BarRow = { id: string; name: string } & Record<string, string | number>;

const axis = { fontSize: 12, fill: '#636363' };
const shortMoney = (value: number) =>
  `$${value.toLocaleString('en-US', { notation: 'compact' })}`;
const shorten = (text: string) => (text.length > 18 ? `${text.slice(0, 17)}…` : text);

export function ChartCard({
  title,
  hint,
  legend,
  children,
}: {
  title: string;
  hint?: string;
  legend?: readonly Series[];
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-[16px] border border-[#DADADA] bg-white p-4">
      <div>
        <h2 className="m-0 font-poppins text-[16px] font-semibold text-[#083F92]">{title}</h2>
        {hint && <p className="m-0 font-poppins text-[12px] text-[#636363]">{hint}</p>}
      </div>
      {legend && (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 font-poppins text-[12px] text-[#151515]">
          {legend.map((series) => (
            <li key={series.key} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: series.color }} />
              {series.label}
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}

function MoneyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: readonly { name?: unknown; value?: unknown }[];
  label?: unknown;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="max-w-[240px] rounded-[10px] border border-[#DADADA] bg-white px-3 py-2 font-poppins text-[12px] text-[#151515] shadow-md">
      {label ? <div className="mb-1 break-words font-semibold">{String(label)}</div> : null}
      {payload.map((item) => (
        <div key={String(item.name)} className="flex justify-between gap-4">
          <span className="text-[#636363]">{String(item.name)}</span>
          <span className="tabular-nums">{formatMoney(Number(item.value))}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Stacked bars, one segment per series. `horizontal` lays the bars on their
 * side, which is what long tournament and organization names need.
 */
export function StackedBars({
  rows,
  series,
  horizontal = false,
}: {
  rows: BarRow[];
  series: readonly Series[];
  horizontal?: boolean;
}) {
  if (rows.length === 0) {
    return <p className="m-0 py-8 text-center font-poppins text-[13px] text-[#636363]">Nothing to show</p>;
  }

  const height = horizontal ? Math.max(160, rows.length * 38 + 40) : 260;

  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout={horizontal ? 'vertical' : 'horizontal'}
          margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid stroke="#ececec" horizontal={!horizontal} vertical={horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tick={axis} tickFormatter={shortMoney} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={130}
                tick={axis}
                tickFormatter={shorten}
                tickLine={false}
                interval={0}
              />
            </>
          ) : (
            <>
              <XAxis dataKey="name" tick={axis} tickLine={false} />
              <YAxis tick={axis} width={48} tickFormatter={shortMoney} tickLine={false} axisLine={false} />
            </>
          )}
          <Tooltip cursor={{ fill: 'rgba(8,63,146,0.06)' }} content={<MoneyTooltip />} />
          {series.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stackId="money"
              fill={item.color}
              stroke="#ffffff"
              strokeWidth={1}
              maxBarSize={horizontal ? 22 : 48}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Each method's share of the total, with the amounts written beside it. */
export function ShareDonut({
  slices,
}: {
  slices: (Series & { amount: number })[];
}) {
  const total = slices.reduce((value, slice) => value + slice.amount, 0);

  if (total === 0) {
    return <p className="m-0 py-8 text-center font-poppins text-[13px] text-[#636363]">Nothing to show</p>;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-[200px] w-[200px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="amount"
              nameKey="label"
              innerRadius={58}
              outerRadius={96}
              stroke="#ffffff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.key} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<MoneyTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="m-0 flex w-full min-w-0 list-none flex-col gap-3 p-0 font-poppins text-[13px] text-[#151515]">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: slice.color }} />
            <span className="min-w-0 flex-1">{slice.label}</span>
            <span className="font-semibold tabular-nums">{formatMoney(slice.amount)}</span>
            <span className="w-10 text-right text-[#636363] tabular-nums">
              {Math.round((slice.amount / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
