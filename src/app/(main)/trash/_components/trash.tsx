'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, History, RotateCcw, Trash2 } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { CoachBadge } from '@/components/ui/coach-badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CountBadge } from '@/components/ui/count-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { Skeleton } from '@/components/ui/skeleton';
import { userAccountHref } from '@/features/players/routes';
import { useAccountActivity, useRestoreAccount, useTrash } from '@/features/users/hooks/use-users';
import type { AccountActivityEntry, TrashedAccount } from '@/features/users/services/user.service';
import { toast } from '@/lib/toast';

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const timeLeft = (until: string) => {
  const hours = Math.max(0, Math.floor((new Date(until).getTime() - Date.now()) / 3_600_000));
  if (hours < 1) return 'Less than an hour';
  const days = Math.floor(hours / 24);
  return days > 0 ? `${days}d ${hours % 24}h` : `${hours}h`;
};

const ACTIONS: Record<AccountActivityEntry['action'], { label: string; tone: string }> = {
  deleted: { label: 'Deleted', tone: 'bg-[#CE2D32]/10 text-[#CE2D32]' },
  restored: { label: 'Restored', tone: 'bg-emerald-50 text-emerald-700' },
  purged: { label: 'Removed from Trash', tone: 'bg-[#F4F4F4] text-[#565656]' },
};

const byLine = (entry: AccountActivityEntry) => {
  if (entry.adminName) return entry.adminName;
  // No admin: the owner deleted it, or the system emptied it from the Trash.
  return entry.action === 'deleted' ? 'Self' : 'System';
};

function Table({ columns, isLoading, children }: { columns: string[]; isLoading: boolean; children: React.ReactNode }) {
  return (
    <table className="w-full border-collapse">
      <thead className="sticky top-0 z-10">
        <tr className="h-[50px] bg-[#083F92] text-left font-poppins text-[13px] font-semibold text-white">
          {columns.map((column) => (
            <th key={column} className="whitespace-nowrap px-6 py-3 font-semibold">{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {isLoading
          ? Array.from({ length: 5 }).map((_, row) => (
              <tr key={row} className="h-[56px] border-b border-[#DADADA]/30">
                {columns.map((column) => (
                  <td key={column} className="px-6 py-3"><Skeleton className="h-4 w-[90px]" /></td>
                ))}
              </tr>
            ))
          : children}
      </tbody>
    </table>
  );
}

const ROW = 'h-[56px] border-b border-[#DADADA]/30 font-poppins text-[13px] text-[#636363] even:bg-[#083F92]/10';

function EmptyRow({ span, children }: { span: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={span}>{children}</td>
    </tr>
  );
}

function Deleted() {
  const { data, isLoading, isError } = useTrash();
  const restore = useRestoreAccount();
  const [target, setTarget] = useState<TrashedAccount | null>(null);
  const accounts = data?.accounts ?? [];
  const columns = ['Name', 'Email', 'Deleted on', 'Deleted by', 'Time left', 'Action'];

  const submit = () => {
    if (!target) return;
    restore.mutate(target._id, {
      onSuccess: () => toast.success('Account restored'),
      onError: (error) => {
        const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
        toast.error(message ?? 'Could not restore this account');
      },
      onSettled: () => setTarget(null),
    });
  };

  return (
    <>
      <Table columns={columns} isLoading={isLoading}>
        {accounts.length > 0 ? (
          accounts.map((account) => (
            <tr key={account._id} className={ROW}>
              <td className="max-w-[220px] px-6 py-3">
                <span className="flex items-center gap-2">
                  <Link href={userAccountHref(account._id)} className="truncate font-semibold underline-offset-2 hover:underline">
                    {account.name}
                  </Link>
                  {account.role === 'coach' && <CoachBadge />}
                </span>
              </td>
              <td className="max-w-[240px] truncate px-6 py-3 font-semibold" title={account.email}>{account.email}</td>
              <td className="whitespace-nowrap px-6 py-3">{formatDateTime(account.deletedAt)}</td>
              <td className="px-6 py-3">{account.deletedByName || '—'}</td>
              <td className="whitespace-nowrap px-6 py-3 font-semibold">{timeLeft(account.restorableUntil)}</td>
              <td className="px-6 py-3">
                <button
                  type="button"
                  onClick={() => setTarget(account)}
                  className="flex cursor-pointer items-center gap-1.5 font-semibold text-[#083F92] underline hover:opacity-80"
                >
                  <RotateCcw className="h-4 w-4" /> Restore
                </button>
              </td>
            </tr>
          ))
        ) : (
          <EmptyRow span={columns.length}>
            <EmptyState
              icon={Trash2}
              title={isError ? 'Could not load the Trash' : 'Trash is empty'}
              description={isError ? 'Refresh the page to try again.' : 'Deleted accounts appear here for 3 days.'}
            />
          </EmptyRow>
        )}
      </Table>

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Restore account"
        description={`${target?.name ?? 'This account'} and its players will be back, and ${target?.email ?? 'the email'} can sign in again.`}
        confirmText="Restore"
        loadingText="Restoring..."
        tone="primary"
        icon={RotateCcw}
        isLoading={restore.isPending}
        onConfirm={submit}
      />
    </>
  );
}

function Activity() {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useAccountActivity();
  const entries = data?.pages.flatMap((page) => page.data?.entries ?? []) ?? [];
  const columns = ['When', 'Action', 'Account', 'By', 'Reason'];

  return (
    <>
      <Table columns={columns} isLoading={isLoading}>
        {entries.length > 0 ? (
          entries.map((entry) => (
            <tr key={entry._id} className={ROW}>
              <td className="whitespace-nowrap px-6 py-3">{formatDateTime(entry.createdAt)}</td>
              <td className="px-6 py-3">
                <span className={`whitespace-nowrap rounded-full px-3 py-0.5 text-[12px] font-semibold ${ACTIONS[entry.action].tone}`}>
                  {ACTIONS[entry.action].label}
                </span>
              </td>
              <td className="max-w-[260px] px-6 py-3">
                <Link href={userAccountHref(entry.userId)} className="block truncate font-semibold underline-offset-2 hover:underline">
                  {entry.name}
                </Link>
                <span className="block truncate text-[11px]">{entry.email}</span>
              </td>
              <td className="px-6 py-3">{byLine(entry)}</td>
              <td className="max-w-[320px] px-6 py-3 [overflow-wrap:anywhere]">{entry.reason || '—'}</td>
            </tr>
          ))
        ) : (
          <EmptyRow span={columns.length}>
            <EmptyState
              icon={History}
              title={isError ? 'Could not load the log' : 'Nothing logged yet'}
              description={isError ? 'Refresh the page to try again.' : 'Deletes and restores are recorded here.'}
            />
          </EmptyRow>
        )}
      </Table>
      {!isLoading && (
        <InfiniteScrollFooter
          hasNextPage={Boolean(hasNextPage)}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          itemCount={entries.length}
          label="entry"
        />
      )}
    </>
  );
}

const TABS = [
  { value: 'deleted', label: 'Deleted accounts' },
  { value: 'log', label: 'Activity log' },
] as const;

export default function Trash() {
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('deleted');
  const { data, isLoading } = useTrash();

  return (
    <PageTransition>
      <div data-fit-screen className="flex h-full w-full flex-col gap-3 font-sans">
        <Link href="/users" className="flex w-fit items-center gap-2 font-poppins text-[#083F92] transition-opacity hover:opacity-80">
          <ChevronLeft className="h-5 w-5 stroke-[3]" />
          <span className="text-[16px] font-medium">Back to Users</span>
        </Link>

        <div className="flex items-center gap-3">
          <h1 className="m-0 font-poppins text-[28px] font-bold leading-[36px] text-[#083F92] sm:text-[30px] sm:leading-[40px]">Trash</h1>
          <CountBadge count={data?.accounts.length} label="account" isLoading={isLoading} />
        </div>

        <div role="tablist" aria-label="Trash" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={`cursor-pointer rounded-full px-5 py-2 font-poppins text-[13px] font-semibold transition-colors ${
                tab === item.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative flex min-h-[360px] w-full flex-1 flex-col overflow-hidden rounded-[24px] border border-[#DADADA] bg-white shadow-sm">
          <div className="app-scroll min-h-0 w-full flex-1 overflow-auto">{tab === 'deleted' ? <Deleted /> : <Activity />}</div>
        </div>
      </div>
    </PageTransition>
  );
}
