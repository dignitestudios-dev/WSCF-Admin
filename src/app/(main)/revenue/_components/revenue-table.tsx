import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { CircleDollarSign } from 'lucide-react';

export interface Column<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  /** Money and counts line up on the right. */
  numeric?: boolean;
}

/** One plain table for every breakdown on the revenue page. */
export function RevenueTable<Row>({
  columns,
  rows,
  rowKey,
  isLoading,
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  isLoading: boolean;
}) {
  return (
    <div className="w-full overflow-x-auto rounded-[16px] border border-[#DADADA] bg-white app-scroll">
      <table className="w-full min-w-[720px] border-collapse font-poppins text-[13px]">
        <thead>
          <tr className="h-[46px] bg-[#083F92] text-white">
            {columns.map((column) => (
              <th
                key={column.header}
                className={`px-4 py-3 font-semibold ${column.numeric ? 'text-right' : 'text-left'}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: 4 }, (_, i) => (
              <tr key={i} className="border-b border-[#DADADA]/30">
                <td colSpan={columns.length} className="px-4 py-3">
                  <Skeleton className="h-4 w-full" />
                </td>
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState
                  icon={CircleDollarSign}
                  title="Nothing to show"
                  description="No money was recorded for this selection."
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-[#DADADA]/30 text-[#151515] even:bg-[#083F92]/5"
              >
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={`px-4 py-3 align-top ${
                      column.numeric
                        ? 'whitespace-nowrap text-right tabular-nums'
                        : 'break-words [overflow-wrap:anywhere]'
                    }`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
