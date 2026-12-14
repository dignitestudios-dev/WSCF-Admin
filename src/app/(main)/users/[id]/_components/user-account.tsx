'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, UserRound, UsersRound } from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import { CoachBadge } from '@/components/ui/coach-badge';
import { CopyButton } from '@/components/ui/copy-button';
import { EmailVerifiedBadge } from '@/components/ui/email-verified-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { playerProfileHref } from '@/features/players/routes';
import { useUserDetails } from '@/features/users/hooks/use-users';
import type { AccountPlayer, Guardian } from '@/features/users/services/user.service';

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    : '—';

const MEMBERSHIP_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  expired: 'bg-[#CE2D32]/10 text-[#CE2D32]',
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

function PlayerRow({ player }: { player: AccountPlayer }) {
  const membership = player.membership?.status;
  const rating = player.ratingStatus === 'unrated' ? 'Unrated' : player.ratingStatus === 'pending' ? 'Pending' : player.rating;

  return (
    <li>
      <Link
        href={playerProfileHref(player._id)}
        className="flex flex-col gap-3 rounded-[12px] border border-[#083F92]/20 px-5 py-4 transition-colors hover:bg-[#083F92]/5 md:flex-row md:items-center md:justify-between"
      >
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
      </Link>
    </li>
  );
}

export default function UserAccount() {
  const router = useRouter();
  const id = useParams()?.id as string;
  const { data, isLoading, isError } = useUserDetails(id);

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
                    <PlayerRow key={player._id} player={player} />
                  ))}
                </ul>
              ) : (
                <EmptyState icon={UsersRound} title="No players yet" description="No player has been added on this account." />
              )}
            </section>
          </>
        )}
      </div>
    </PageTransition>
  );
}
