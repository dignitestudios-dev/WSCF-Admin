'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FileSpreadsheet, Trash2, UserRound } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { CoachBadge } from '@/components/ui/coach-badge';
import { CountBadge } from '@/components/ui/count-badge';
import { EmailVerifiedBadge } from '@/components/ui/email-verified-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Highlight } from '@/components/ui/highlight';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useListParams } from '@/hooks/use-list-params';
import { useRowLink } from '@/hooks/use-row-link';
import { userAccountHref } from '@/features/players/routes';
import { useInfiniteUsers } from '@/features/users/hooks/use-users';
import { userService, type AccountRoleFilter, type EmailVerifiedFilter } from '@/features/users/services/user.service';
import { DeleteAccountDialog } from '@/features/users/components/delete-account-dialog';
import { toast } from '@/lib/toast';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'verified', label: 'Email verified' },
  { value: 'unverified', label: 'Not verified' },
] as const;

const ROLE_TABS = [
  { value: 'all', label: 'Everyone' },
  { value: 'player', label: 'Parents' },
  { value: 'coach', label: 'Coaches' },
] as const;

const COLUMNS = ['Name', 'Email', 'Phone', 'City', 'Players', 'Email Status', 'Joined'];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

export default function Users() {
  // Search and filter live in the URL, so a filtered list survives opening an
  // account and coming back.
  const { searchInput, setSearchInput, search, getFilter, setFilter } = useListParams();
  const [isExporting, setIsExporting] = useState(false);
  const rowLink = useRowLink();
  const [toDelete, setToDelete] = useState<{ _id: string; name: string } | null>(null);

  const raw = getFilter('emailVerified');
  const emailVerified: EmailVerifiedFilter = raw === 'verified' || raw === 'unverified' ? raw : 'all';

  const rawRole = getFilter('role');
  const role: AccountRoleFilter = rawRole === 'player' || rawRole === 'coach' ? rawRole : 'all';

  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteUsers(
    search,
    emailVerified,
    role
  );
  const users = data?.pages.flatMap((page) => page.data?.users ?? []) ?? [];
  const totalItems = data?.pages[0]?.data?.pagination?.totalItems;

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const blob = await userService.exportUsers();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      toast.error('Failed to export users');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <PageTransition>
      <div data-fit-screen className="flex h-full w-full flex-col gap-3 font-sans select-none">
        <div className="flex w-full flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex w-full flex-col gap-4 sm:max-w-[680px] sm:flex-row sm:items-center sm:gap-6">
            <div className="flex shrink-0 items-center gap-3">
              <h1 className="m-0 font-poppins text-[28px] font-bold leading-[36px] text-[#083F92] sm:text-[30px] sm:leading-[40px]">
                Users
              </h1>
              <CountBadge count={totalItems} label="user" isLoading={isLoading} filtered={Boolean(search) || emailVerified !== 'all' || role !== 'all'} />
            </div>
            <div className="w-full sm:w-auto">
              <SearchInput
                value={searchInput}
                onChangeValue={setSearchInput}
                placeholder="Search by name, club, player or member ID"
              />
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-3 sm:w-auto">
          <Link
            href="/trash"
            aria-label="Trash"
            title="Deleted accounts"
            className="flex h-[56px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[100px] bg-[#083F92]/10 px-5 font-poppins text-[14px] font-medium text-[#000000] shadow-sm transition-colors hover:bg-[#083F92]/15"
          >
            <Trash2 className="h-5 w-5 text-[#083F92]" />
            Trash
          </Link>

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="flex h-[56px] w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-[100px] bg-[#083F92]/10 px-[15px] py-[15px] text-[#000000] shadow-sm transition-colors hover:bg-[#083F92]/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <div className="relative flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#083F92] text-white shadow-md">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <span className="pr-2 font-poppins text-[14px] font-medium leading-[20px] tracking-[-0.019em]">
              {isExporting ? 'Exporting...' : 'Export As CSV'}
            </span>
          </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
        <div role="tablist" aria-label="Account type" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={role === tab.value}
              onClick={() => setFilter('role', tab.value === 'all' ? '' : tab.value)}
              className={`cursor-pointer rounded-full px-5 py-2 font-poppins text-[13px] font-semibold transition-colors ${
                role === tab.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div role="tablist" aria-label="Email verification" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={emailVerified === tab.value}
              onClick={() => setFilter('emailVerified', tab.value === 'all' ? '' : tab.value)}
              className={`cursor-pointer rounded-full px-5 py-2 font-poppins text-[13px] font-semibold transition-colors ${
                emailVerified === tab.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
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
                    <tr key={row} className="h-[56px] border-b border-[#DADADA]/30">
                      {[...COLUMNS, 'Action'].map((column) => (
                        <td key={column} className="px-6 py-3"><Skeleton className="h-4 w-[90px]" /></td>
                      ))}
                    </tr>
                  ))
                ) : users.length > 0 ? (
                  users.map((user, index) => {
                    const names = user.players.map((player) => player.name).join(', ');
                    return (
                      <tr
                        key={user._id}
                        {...rowLink(userAccountHref(user._id))}
                        className={`h-[56px] cursor-pointer transition-colors hover:bg-[#083F92]/15 border-b border-[#DADADA]/30 font-poppins text-[13px] text-[#636363] ${
                          index % 2 !== 0 ? 'bg-[#083F92]/10' : 'bg-white'
                        }`}
                      >
                        <td className="max-w-[220px] px-6 py-3" title={user.name}>
                          <span className="flex items-center gap-2">
                            <span className="truncate font-semibold">
                              <Highlight text={user.name} query={search} />
                            </span>
                            {user.role === 'coach' && <CoachBadge />}
                            {user.status === 'inactive' && <CoachBadge className="bg-[#CE2D32]/10 text-[#CE2D32]" label="Suspended" />}
                          </span>
                          {user.clubName && (
                            <span className="block truncate text-[11px] text-[#8C8C8C]">
                              <Highlight text={user.clubName} query={search} />
                            </span>
                          )}
                        </td>
                        <td className="max-w-[220px] truncate px-6 py-3 font-semibold" title={user.email}>
                          <Highlight text={user.email} query={search} />
                        </td>
                        <td className="px-6 py-3 font-semibold whitespace-nowrap">{user.phone || '—'}</td>
                        <td className="max-w-[140px] truncate px-6 py-3 font-semibold" title={user.city ?? undefined}>
                          {user.city || '—'}
                        </td>
                        <td className="max-w-[240px] px-6 py-3">
                          {user.players.length > 0 ? (
                            <>
                              <span className="block truncate font-semibold" title={names}>
                                <Highlight text={names} query={search} />
                              </span>
                              <span className="block text-[11px] text-[#8C8C8C]">
                                {user.activeMemberCount} of {user.players.length} with an active membership
                              </span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-6 py-3">
                          <EmailVerifiedBadge verified={user.isEmailVerified} />
                        </td>
                        <td className="px-6 py-3 font-semibold whitespace-nowrap">{formatDate(user.createdAt)}</td>
                        <td className="px-6 py-3 text-right">
                          <span className="flex items-center justify-end gap-4">
                            <Link
                              href={userAccountHref(user._id)}
                              className="font-semibold tracking-[-0.02em] whitespace-nowrap underline transition-opacity hover:opacity-80"
                            >
                              View Details
                            </Link>
                            <button
                              type="button"
                              onClick={() => setToDelete({ _id: user._id, name: user.name })}
                              aria-label={`Delete ${user.name}`}
                              title="Delete account"
                              className="cursor-pointer text-[#CE2D32] transition-opacity hover:opacity-70"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={COLUMNS.length + 1}>
                      <EmptyState
                        icon={UserRound}
                        title={isError ? 'Could not load users' : 'No users found'}
                        description={isError ? 'Refresh the page to try again.' : 'Try a different search or filter.'}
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
                itemCount={users.length}
                label="user"
              />
            )}
          </div>
        </div>
      </div>

      <DeleteAccountDialog account={toDelete} onClose={() => setToDelete(null)} />
    </PageTransition>
  );
}
