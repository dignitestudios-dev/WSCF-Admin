'use client';

import { useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { Skeleton } from '@/components/ui/skeleton';

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
}

/** A request list: one row each, and the row opens its details. */
export function RequestsTable<T extends { _id: string }>({
  columns,
  rows,
  hrefOf,
  isLoading,
  isError,
  emptyIcon,
  emptyText,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: {
  columns: Column<T>[];
  rows: T[];
  /** Without it the rows are not clickable. */
  hrefOf?: (row: T) => string;
  isLoading: boolean;
  isError: boolean;
  emptyIcon: LucideIcon;
  emptyText: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}) {
  const router = useRouter();

  if (isLoading) return <Skeleton className="h-[260px] w-full rounded-[24px]" />;

  if (rows.length === 0) {
    return (
      <div className="rounded-[24px] border border-[#DADADA] bg-white">
        <EmptyState
          icon={emptyIcon}
          title={isError ? 'Could not load requests' : 'No requests'}
          description={isError ? 'Refresh the page to try again.' : emptyText}
        />
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-[24px] border border-[#DADADA] bg-white shadow-sm">
      <div className="w-full overflow-x-auto app-scroll">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="h-[50px] bg-[#083F92] text-left text-[13px] font-semibold text-white">
              {columns.map((column) => (
                <th key={column.header} className="px-6 py-3 font-semibold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row._id}
                tabIndex={hrefOf ? 0 : undefined}
                onClick={hrefOf ? () => router.push(hrefOf(row)) : undefined}
                onKeyDown={hrefOf ? (event) => event.key === 'Enter' && router.push(hrefOf(row)) : undefined}
                className={`h-[50px] ${hrefOf ? 'cursor-pointer' : ''} border-b border-[#DADADA]/30 text-[13px] text-[#636363] transition-colors ${hrefOf ? 'hover:bg-[#083F92]/15' : ''} ${
                  index % 2 !== 0 ? 'bg-[#083F92]/10' : 'bg-white'
                }`}
              >
                {columns.map((column) => (
                  <td key={column.header} className="max-w-[320px] px-6 py-3 [overflow-wrap:anywhere]">
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfiniteScrollFooter
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        itemCount={rows.length}
        label="request"
      />
    </div>
  );
}
