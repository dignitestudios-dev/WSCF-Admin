'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Ban, ChevronLeft, RotateCcw, ShieldCheck, Trash2, UserRound, UsersRound } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { CoachBadge } from '@/components/ui/coach-badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toast } from '@/lib/toast';
import { CopyButton } from '@/components/ui/copy-button';
import { EmailVerifiedBadge } from '@/components/ui/email-verified-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { playerProfileHref } from '@/features/players/routes';
import { DeleteAccountDialog } from '@/features/users/components/delete-account-dialog';
import { useAccountAccess, useRestoreAccount, useUserDetails } from '@/features/users/hooks/use-users';
import type { AccountAuditEntry, AccountPlayer, Guardian } from '@/features/users/services/user.service';

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    : '—';

const MEMBERSHIP_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  expired: 'bg-[#CE2D32]/10 text-[#CE2D32]',
};

const AUDIT: Record<AccountAuditEntry['action'], { label: string; tone: string }> = {
  suspended: { label: 'Suspended', tone: 'bg-[#CE2D32]/10 text-[#CE2D32]' },
  reinstated: { label: 'Access restored', tone: 'bg-emerald-50 text-emerald-700' },
  deleted: { label: 'Deleted', tone: 'bg-[#CE2D32]/10 text-[#CE2D32]' },
  restored: { label: 'Restored from Trash', tone: 'bg-emerald-50 text-emerald-700' },
  purged: { label: 'Removed from Trash', tone: 'bg-[#F4F4F4] text-[#565656]' },
};

function Detail({ label, value, copy }: { label: string; value: string | null; copy?: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-[12px] leading-[18px] text-[#8C8C8C]">{label}</dt>
      <dd className="m-0 flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 select-text text-[15px] font-semibold text-[#181818] [overflow-wrap:anywhere]">
          {value || '—'}
        </span>
        {copy && value && <CopyButton value={value} what={copy} />}
      </dd>
    </div>
  );
}

function ParentCard({ title, parent }: { title: string; parent: Guardian | null }) {
  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-[18px] font-semibold text-[#083F92]">{title}</h2>
        {parent?.relation && (
          <span className="rounded-full bg-[#083F92]/10 px-3 py-0.5 text-[12px] font-semibold capitalize text-[#083F92]">
            {parent.relation}
          </span>
        )}
      </div>
      {parent ? (
        <dl className="m-0 grid gap-4 sm:grid-cols-2">
          <Detail label="Name" value={parent.name} />
          <Detail label="Contact No." value={parent.phone} />
          <div className="sm:col-span-2">
            <Detail label="Email" value={parent.email} copy="email" />
          </div>
        </dl>
      ) : (
        <p className="m-0 text-[13px] text-[#8C8C8C]">No second parent or guardian was added.</p>
      )}
    </section>
  );
}

const PLAYER_ROW = 'flex flex-col gap-3 rounded-[12px] border border-[#083F92]/20 px-5 py-4 md:flex-row md:items-center md:justify-between';

/** A deleted account's players have no profile page, so their rows do not link. */
function PlayerRow({ player, readOnly }: { player: AccountPlayer; readOnly: boolean }) {
  const membership = player.membership?.status;
  const rating = player.ratingStatus === 'unrated' ? 'Unrated' : player.ratingStatus === 'pending' ? 'Pending' : player.rating;

  const body = (
    <>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[16px] font-semibold text-[#083F92] [overflow-wrap:anywhere]">{player.name}</span>
            {player.status === 'inactive' && (
              <span className="rounded-full bg-[#CE2D32]/10 px-2 py-0.5 text-[11px] font-semibold text-[#CE2D32]">Inactive</span>
            )}
          </span>
          <span className="block text-[13px] text-[#636363]">
            {[
              player.membershipId ? `ID ${player.membershipId}` : 'No member ID',
              player.grade ? `Grade ${player.grade}` : null,
              player.team?.name ?? 'No team',
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-5">
          <span className="text-right">
            <span className="block text-[11px] text-[#8C8C8C]">Rating</span>
            <span className="text-[15px] font-bold text-[#083F92] tabular-nums">{rating}</span>
          </span>
          <span
            className={`rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${
              MEMBERSHIP_STYLES[membership ?? ''] ?? 'bg-[#F4F4F4] text-[#636363]'
            }`}
          >
            {membership ? `${membership} membership` : 'No membership'}
          </span>
        </span>
    </>
  );

  return (
    <li>
      {readOnly ? (
        <div className={PLAYER_ROW}>{body}</div>
      ) : (
        <Link href={playerProfileHref(player._id)} className={`${PLAYER_ROW} transition-colors hover:bg-[#083F92]/5`}>
          {body}
        </Link>
      )}
    </li>
  );
}

export default function UserAccount() {
  const router = useRouter();
  const id = useParams()?.id as string;
  const { data, isLoading, isError } = useUserDetails(id);
  const { suspend, reinstate } = useAccountAccess(id);
  const [accessDialogOpen, setAccessDialogOpen] = useState(false);
  const [accessReason, setAccessReason] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const restore = useRestoreAccount();
  const deletion = data?.user.deletion ?? null;

  const submitRestore = () => {
    restore.mutate(id, {
      onSuccess: () => toast.success('Account restored'),
      onError: (error) => {
        const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
        toast.error(message ?? 'Could not restore this account');
      },
      onSettled: () => setRestoreOpen(false),
    });
  };

  const isSuspended = data?.user.status === 'inactive';
  const isChangingAccess = suspend.isPending || reinstate.isPending;

  const submitAccessChange = () => {
    const action = isSuspended ? reinstate : suspend;
    action.mutate(accessReason.trim(), {
      onSuccess: () => {
        toast.success(isSuspended ? 'Access restored' : 'Account suspended');
        setAccessDialogOpen(false);
        setAccessReason('');
      },
      onError: (error) => {
        const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
        toast.error(message ?? 'Could not change this account');
      },
    });
  };

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-5 pb-12 font-poppins">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex w-fit cursor-pointer items-center gap-2 pt-4 text-[#083F92] transition-opacity hover:opacity-80"
        >
          <ChevronLeft className="h-5 w-5 stroke-[3]" />
          <span className="text-[18px] font-medium leading-[27px]">Back</span>
        </button>

        {isLoading ? (
          <>
            <Skeleton className="h-[140px] w-full rounded-[24px]" />
            <div className="grid gap-5 lg:grid-cols-2">
              <Skeleton className="h-[180px] w-full rounded-[24px]" />
              <Skeleton className="h-[180px] w-full rounded-[24px]" />
            </div>
          </>
        ) : isError || !data ? (
          <div className="rounded-[24px] border border-[#DADADA] bg-white">
            <EmptyState icon={UserRound} title="User not found" description="This account may have been removed." />
          </div>
        ) : (
          <>
            <header className="flex flex-col gap-4 rounded-[24px] bg-[#083F92] px-6 py-7 text-white shadow-md md:px-10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="m-0 text-[30px] font-semibold leading-[38px] [overflow-wrap:anywhere]">{data.user.name}</h1>
                  {data.user.role === 'coach' && <CoachBadge className="bg-white text-[#083F92]" />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="select-text text-[14px] text-[#DBDBDB] [overflow-wrap:anywhere]">{data.user.email}</span>
                  <CopyButton
                    value={data.user.email}
                    what="email"
                    className="text-white/80 hover:bg-white/15 hover:text-white focus-visible:ring-white/60"
                  />
                  <EmailVerifiedBadge verified={data.user.isEmailVerified} />
                </div>
              </div>
              {!deletion && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setAccessDialogOpen(true)}
                    className="flex w-fit cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#083F92] shadow-sm transition-opacity hover:opacity-90"
                  >
                    {isSuspended ? <ShieldCheck className="h-4 w-4" /> : <Ban className="h-4 w-4 text-[#CE2D32]" />}
                    {isSuspended ? 'Restore access' : 'Suspend account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="flex w-fit cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#CE2D32] shadow-sm transition-opacity hover:opacity-90"
                  >
                    <Trash2 className="h-4 w-4" /> Delete account
                  </button>
                </div>
              )}
              <dl className="m-0 flex flex-wrap gap-x-10 gap-y-3 select-text">
                {[
                  ['Phone', data.user.phone],
                  ['Address', data.user.address.streetAddress],
                  ['City', data.user.address.city],
                  ['Zip Code', data.user.address.zipCode?.toString()],
                  ...(data.user.coach
                    ? [
                        ['Club / Team', data.user.coach.clubName],
                        ['Safe Play Accepted', formatDate(data.user.coach.safePlayAcceptedAt ?? undefined)],
                        ['Parent Release on File', formatDate(data.user.coach.parentReleaseAcceptedAt ?? undefined)],
                      ]
                    : []),
                  ['Joined', formatDate(data.user.createdAt)],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[12px] text-white/70">{label}</dt>
                    <dd className="m-0 text-[15px] font-medium [overflow-wrap:anywhere]">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
            </header>

            {deletion && (
              <div className="flex flex-col gap-3 rounded-[24px] border border-[#CE2D32]/30 bg-[#CE2D32]/5 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="m-0 text-[15px] font-semibold text-[#CE2D32]">
                    This account was deleted{deletion.deletedAt && ` on ${formatDate(deletion.deletedAt)}`}
                  </p>
                  <p className="m-0 mt-1 text-[14px] text-[#181818]">
                    Deleted by {deletion.deletedByName || 'unknown'}. It is kept for history and cannot be edited.
                  </p>
                </div>
                {deletion.canRestore && (
                  <button
                    type="button"
                    onClick={() => setRestoreOpen(true)}
                    className="flex w-fit shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#083F92] px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90"
                  >
                    <RotateCcw className="h-4 w-4" /> Restore
                  </button>
                )}
              </div>
            )}

            {isSuspended && !deletion && (
              <div className="rounded-[24px] border border-[#CE2D32]/30 bg-[#CE2D32]/5 px-6 py-4">
                <p className="m-0 text-[15px] font-semibold text-[#CE2D32]">This account is suspended</p>
                <p className="m-0 mt-1 text-[14px] text-[#181818] [overflow-wrap:anywhere]">
                  Reason: {data.user.suspension?.reason || 'None recorded'}
                  {data.user.suspension?.suspendedAt && ` (since ${formatDate(data.user.suspension.suspendedAt)})`}
                </p>
              </div>
            )}

            {data.user.role !== 'coach' && (
              <div className="grid gap-5 lg:grid-cols-2">
                <ParentCard title="Primary Parent" parent={data.primaryParent} />
                <ParentCard title="Secondary Parent" parent={data.secondaryParent} />
              </div>
            )}

            <section className="flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm">
              <h2 className="m-0 text-[20px] font-semibold text-[#083F92]">Players ({data.players.length})</h2>
              {data.players.length > 0 ? (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {data.players.map((player) => (
                    <PlayerRow key={player._id} player={player} readOnly={Boolean(deletion)} />
                  ))}
                </ul>
              ) : (
                <EmptyState icon={UsersRound} title="No players yet" description="No player has been added on this account." />
              )}
            </section>
            <section className="flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm">
              <h2 className="m-0 text-[20px] font-semibold text-[#083F92]">Access history</h2>
              {data.auditLog.length > 0 ? (
                <ol className="m-0 flex list-none flex-col gap-3 p-0">
                  {data.auditLog.map((entry) => (
                    <li key={entry._id} className="rounded-[12px] border border-[#DADADA] px-5 py-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-0.5 text-[12px] font-semibold ${AUDIT[entry.action].tone}`}>
                          {AUDIT[entry.action].label}
                        </span>
                        <span className="text-[13px] text-[#636363]">
                          {formatDate(entry.createdAt)} by {entry.adminName || (entry.action === 'deleted' ? 'the owner' : 'the system')}
                        </span>
                      </span>
                      {entry.reason && (
                        <span className="mt-1 block text-[14px] text-[#181818] [overflow-wrap:anywhere]">{entry.reason}</span>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="m-0 text-[13px] text-[#8C8C8C]">Nothing has been recorded for this account.</p>
              )}
            </section>
          </>
        )}
      </div>

      <ConfirmDialog
        open={accessDialogOpen}
        onOpenChange={(open) => {
          setAccessDialogOpen(open);
          if (!open) setAccessReason('');
        }}
        title={isSuspended ? 'Restore access' : 'Suspend account'}
        description={
          isSuspended
            ? `${data?.user.name ?? 'This person'} will be able to sign in again, and will be emailed.`
            : `${data?.user.name ?? 'This person'} will be signed out of every device, will see your reason, and will be emailed it.`
        }
        confirmText={isSuspended ? 'Restore access' : 'Suspend'}
        loadingText={isSuspended ? 'Restoring...' : 'Suspending...'}
        tone={isSuspended ? 'primary' : 'danger'}
        icon={isSuspended ? ShieldCheck : Ban}
        isLoading={isChangingAccess}
        confirmDisabled={accessReason.trim().length < 3}
        onConfirm={submitAccessChange}
      >
        <div className="mt-4 w-full text-left">
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {isSuspended ? 'Reason for restoring access *' : 'Reason for suspending *'}
          </label>
          <textarea
            className="min-h-[100px] w-full resize-none rounded-md border border-gray-300 p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]"
            placeholder="This is shown to the person and kept in the log..."
            maxLength={500}
            value={accessReason}
            onChange={(event) => setAccessReason(event.target.value)}
          />
        </div>
      </ConfirmDialog>

      <DeleteAccountDialog
        account={deleteOpen && data ? { _id: id, name: data.user.name } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push('/users')}
      />
      <ConfirmDialog
        open={restoreOpen}
        onOpenChange={setRestoreOpen}
        title="Restore account"
        description={`${data?.user.name ?? 'This account'} and its players will be back, and ${data?.user.email ?? 'the email'} can sign in again.`}
        confirmText="Restore"
        loadingText="Restoring..."
        tone="primary"
        icon={RotateCcw}
        isLoading={restore.isPending}
        onConfirm={submitRestore}
      />
    </PageTransition>
  );
}
