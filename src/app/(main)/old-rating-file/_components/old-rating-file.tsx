'use client';

import { accountWord } from '@/lib/account-word';
import { useState } from 'react';
import Link from 'next/link';
import { playerProfileHref } from '@/features/players/routes';
import { History, Undo2, UserPlus } from 'lucide-react';
import { AssignRecordDialog } from './assign-record-dialog';
import { PageTransition } from '@/components/animations/page-transition';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CountBadge } from '@/components/ui/count-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Highlight } from '@/components/ui/highlight';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useListParams } from '@/hooks/use-list-params';
import { useInfiniteMasterFile, useReleaseRating } from '@/features/ratings/hooks/use-ratings';
import type { MasterFileRecord, MasterFileStatus } from '@/features/ratings/services/rating.service';

const TABS = [
  { value: '', label: 'All', count: 'total' },
  { value: 'available', label: 'Available', count: 'available' },
  { value: 'taken', label: 'Taken', count: 'taken' },
] as const;

const COLUMNS = ['First Name', 'Last Name', 'Rating', 'Sigma', 'Status', 'Taken By'];

const fullName = (person: { firstName?: string; lastName?: string }) =>
  [person.firstName, person.lastName].filter(Boolean).join(' ');

function releaseMessage(record: MasterFileRecord) {
  const player = record.player;
  if (!player) {
    return `The rating ${record.localRating} for ${fullName(record)} will be available again for new signups.`;
  }
  const current = player.ratingStatus === 'unrated' ? 'unrated' : `rated ${player.rating}`;
  return `${fullName(player)} is currently ${current} and will become Unrated (0). The rating ${record.localRating} will be available again for new signups. The ${accountWord(player.ownerRole)} is not emailed.`;
}

export default function OldRatingFile() {
  const { searchInput, setSearchInput, search, getFilter, setFilter } = useListParams();
  const raw = getFilter('status');
  const status: MasterFileStatus | '' = raw === 'taken' || raw === 'available' ? raw : '';

  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteMasterFile(search, status);
  const records = data?.pages.flatMap((page) => page.data?.records ?? []) ?? [];
  const counts = data?.pages[0]?.data?.counts;
  const totalItems = data?.pages[0]?.pagination?.totalItems;

  const [releasing, setReleasing] = useState<MasterFileRecord | null>(null);
  const { mutate: release, isPending } = useReleaseRating();
  const [assigning, setAssigning] = useState<MasterFileRecord | null>(null);

  return (
    <PageTransition>
      <div data-fit-screen className="flex h-full w-full flex-col gap-3 font-sans select-none">
        <div className="flex w-full flex-col gap-4 sm:max-w-[680px] sm:flex-row sm:items-center sm:gap-6">
          <div className="flex shrink-0 items-center gap-3">
            <h1 className="m-0 font-poppins text-[28px] font-bold leading-[36px] text-[#083F92] sm:text-[30px] sm:leading-[40px]">
              Old Rating File
            </h1>
            <CountBadge count={totalItems} label="record" isLoading={isLoading} filtered={Boolean(search) || Boolean(status)} />
          </div>
          <div className="w-full sm:w-auto">
            <SearchInput value={searchInput} onChangeValue={setSearchInput} placeholder="Search by name" />
          </div>
        </div>

        <p className="font-poppins text-[13px] text-[#8C8C8C]">
          Last year&apos;s ratings. A new player takes the matching name when their membership is paid. Assign an
          available rating to a player yourself, or release one to take it back.
        </p>

        <div role="tablist" aria-label="Rating status" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              onClick={() => setFilter('status', tab.value)}
              className={`cursor-pointer rounded-full px-5 py-2 font-poppins text-[13px] font-semibold transition-colors ${
                status === tab.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              }`}
            >
              {tab.label}
              {counts && <span className="ml-1.5 tabular-nums opacity-70">{counts[tab.count].toLocaleString('en-US')}</span>}
            </button>
          ))}
        </div>

        <div className="relative flex min-h-[360px] w-full flex-1 flex-col overflow-hidden rounded-[24px] border border-[#DADADA] bg-white shadow-sm">
          <div className="app-scroll min-h-0 w-full flex-1 overflow-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="h-[50px] bg-[#083F92] text-left font-poppins text-[13px] font-semibold text-white">
                  {COLUMNS.map((column) => (
                    <th key={column} className="px-6 py-3 font-semibold whitespace-nowrap">{column}</th>
                  ))}
                  <th className="px-6 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, row) => (
                    <tr key={row} className="h-[50px] border-b border-[#DADADA]/30">
                      {[...COLUMNS, 'Action'].map((column) => (
                        <td key={column} className="px-6 py-3"><Skeleton className="h-4 w-[80px]" /></td>
                      ))}
                    </tr>
                  ))
                ) : records.length > 0 ? (
                  records.map((record, index) => (
                    <tr
                      key={record._id}
                      className={`h-[50px] border-b border-[#DADADA]/30 font-poppins text-[13px] text-[#636363] ${
                        index % 2 !== 0 ? 'bg-[#083F92]/10' : 'bg-white'
                      }`}
                    >
                      <td className="max-w-[180px] truncate px-6 py-3 font-semibold" title={record.firstName}>
                        <Highlight text={record.firstName} query={search} />
                      </td>
                      <td className="max-w-[180px] truncate px-6 py-3 font-semibold" title={record.lastName}>
                        <Highlight text={record.lastName} query={search} />
                      </td>
                      <td className="px-6 py-3 font-bold text-[#083F92] tabular-nums">{record.localRating}</td>
                      <td className="px-6 py-3 tabular-nums">{record.sigma || '—'}</td>
                      <td className="px-6 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                            record.isClaimed ? 'bg-[#083F92] text-white' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {record.isClaimed ? 'Taken' : 'Available'}
                        </span>
                      </td>
                      <td className="max-w-[240px] truncate px-6 py-3">
                        {record.player ? (
                          <Link
                            href={playerProfileHref(record.player._id)}
                            className="font-semibold underline transition-opacity hover:opacity-80"
                          >
                            {fullName(record.player)}
                            {record.player.membershipId ? ` · ${record.player.membershipId}` : ''}
                          </Link>
                        ) : record.isClaimed ? (
                          'Player removed'
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-6 py-3 text-right">
                        {record.isClaimed ? (
                          <button
                            type="button"
                            onClick={() => setReleasing(record)}
                            className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[#CE2D32]/40 px-4 text-[12px] font-semibold text-[#CE2D32] transition-colors hover:bg-[#CE2D32]/10"
                          >
                            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Release
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAssigning(record)}
                            className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[#083F92]/40 px-4 text-[12px] font-semibold text-[#083F92] transition-colors hover:bg-[#083F92]/10"
                          >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            Assign
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={COLUMNS.length + 1}>
                      <EmptyState
                        icon={History}
                        title={isError ? 'Could not load the rating file' : counts?.total === 0 ? 'No rating file imported yet' : 'No records found'}
                        description={
                          isError
                            ? 'Refresh the page to try again.'
                            : counts?.total === 0
                              ? "Last year's ratings appear here once the file has been imported."
                              : 'Try a different name or tab.'
                        }
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {!isLoading && (
              <InfiniteScrollFooter
                hasNextPage={Boolean(hasNextPage)}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
                itemCount={records.length}
                label="record"
              />
            )}
          </div>
        </div>
      </div>

      {assigning && (
        <AssignRecordDialog key={assigning._id} record={assigning} onClose={() => setAssigning(null)} />
      )}

      <ConfirmDialog
        open={Boolean(releasing)}
        onOpenChange={(open) => !open && setReleasing(null)}
        title="Release this rating?"
        description={releasing ? releaseMessage(releasing) : ''}
        confirmText="Release"
        loadingText="Releasing..."
        isLoading={isPending}
        onConfirm={() => releasing && release(releasing._id, { onSuccess: () => setReleasing(null) })}
      />
    </PageTransition>
  );
}
