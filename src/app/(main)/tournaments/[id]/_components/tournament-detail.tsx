'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGetTournament } from '@/features/tournaments/hooks/use-get-tournament';
import { useInfiniteTournamentParticipants } from '@/features/tournaments/hooks/use-get-tournament-participants';
import { WinTdExportCard } from '@/features/results/components/wintd-export-card';
import { useDeleteTournament } from '@/features/tournaments/hooks/use-delete-tournament';
import { Skeleton } from '@/components/ui/skeleton';
import { ParticipantDivisionDialog } from '@/features/tournaments/components/participant-division-dialog';
import { tournamentService } from '@/features/tournaments/services/tournament.service';
import { toast } from '@/lib/toast';
import {
  ChevronLeft,
  Edit3,
  Trash2,
  MapPin,
  DollarSign,
  Calendar,
  GitMerge,
  CreditCard,
  Clock,
  Pencil,
  Mail,
  Download
} from 'lucide-react';
import Link from 'next/link';
import { playerProfileHref, userAccountHref } from '@/features/players/routes';
import { DeletedBadge } from '@/components/ui/deleted-badge';
import { PageTransition } from '@/components/animations/page-transition';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ParticipantTeamDialog } from '@/features/tournaments/components/participant-team-dialog';

export default function TournamentDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // The entry whose team is being edited.
  const [participantToEdit, setParticipantToEdit] = useState<{ _id: string; user?: { name?: string }; team?: { _id: string; name?: string } | null } | null>(null);

  const { data: response, isLoading } = useGetTournament(id);
  // The entry whose division is being changed.
  const [participantToMove, setParticipantToMove] = useState<{ _id: string; user?: { name?: string } } | null>(null);

  // Everyone, which the header and its buttons are decided by.
  const {
    data: participantsResponse,
    isLoading: isParticipantsLoading,
  } = useInfiniteTournamentParticipants(id);
  // The rows under the selected tab. "" is the All tab, which is the same query
  // as above and so is not fetched twice.
  const [divisionTab, setDivisionTab] = useState('');
  const {
    data: listResponse,
    isLoading: isListLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteTournamentParticipants(id, undefined, divisionTab || undefined);
  const [isDownloadingChecklist, setIsDownloadingChecklist] = useState(false);
  const { mutate: deleteTournament, isPending: isDeleting } = useDeleteTournament();
  const tournament = response?.data?.tournament;

  const tournamentTitle = tournament?.title || "Tournament";
  // Only a tournament that has not started can be changed; the API enforces it
  // too. Offering Edit on an ongoing or completed one would lead to a form that
  // can only fail.
  const canEdit = tournament?.status === 'upcoming';


  // The name the admin gave it. Nothing is derived from the grade or rating
  // any more — those are the rules behind the name, not the name itself.
  const getDivisionLabel = (d: any) => d?.name || d?.label || 'Division';

  const divisions = tournament?.divisions?.length > 0 
    ? tournament.divisions.map((d: any) => getDivisionLabel(d)).join(', ')
    : 'N/A';
  
  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    });
  };

    const tournamentDetails = {
    location: tournament?.location || "N/A",
    entryFee: `${tournament?.entryFee || 0}${tournament?.payOnSite ? ' (Pay On-Site)' : ''}`,
    paymentMethod: tournament?.payOnSite ? 'Pay On-Site (Cash at venue)' : 'Online Payment (PayPal)',
    date: formatDate(tournament?.date),
    registrationCutoff: tournament?.registrationCutoff ? new Date(tournament.registrationCutoff).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) : 'None',
    division: divisions,
  };

  // Stands where an action button will be, so nothing is offered before it is
  // known which actions apply.
  const buttonSkeleton = (
    <Skeleton className="h-[72px] w-[115px] rounded-[100px] shrink-0" />
  );

  if (isLoading) {
    return (
      <div className="w-full h-full p-6 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          <div className="flex flex-col gap-3 w-full md:w-1/3">
            <Skeleton className="w-[100px] h-6" />
            <Skeleton className="w-full h-8" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {buttonSkeleton}
            {buttonSkeleton}
          </div>
        </div>
        <Skeleton className="w-full h-[500px] rounded-[24px]" />
      </div>
    );
  }

  const registeredPlayers: any[] =
    listResponse?.pages.flatMap((page) => page.data?.participants ?? []) ?? [];
  const totalItems = participantsResponse?.pages[0]?.pagination?.totalItems || 0;
  // Zero only means "nobody registered" once the list has actually arrived.
  // While it is loading, or if it failed, neither Email nor Delete is offered.
  const hasParticipantCount = Boolean(participantsResponse);

  const divisionCounts: Record<string, number> =
    participantsResponse?.pages[0]?.data?.divisionCounts ?? {};
  const divisionTabs = [
    { id: '', label: 'All', count: totalItems },
    ...(tournament?.divisions ?? []).map((d: any) => ({
      id: String(d._id),
      label: getDivisionLabel(d),
      count: divisionCounts[String(d._id)] ?? 0,
    })),
  ];

  // The checklist follows the division tab being looked at.
  const selectedTab = tournament?.divisions?.find((d: any) => d._id === divisionTab);
  const checklistDivision: string = selectedTab ? getDivisionLabel(selectedTab) : '';

  const downloadChecklist = async () => {
    setIsDownloadingChecklist(true);
    try {
      const blob = await tournamentService.downloadChecklist(id, divisionTab || undefined);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${[tournamentTitle, checklistDivision, 'Checklist'].filter(Boolean).join(' ').replace(/[^a-zA-Z0-9]+/g, '-')}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the checklist. Try again.');
    } finally {
      setIsDownloadingChecklist(false);
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col gap-6 w-full h-full font-sans select-none pb-12">

        {/* Top Header Row */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          {/* Back button and title */}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-1.5 text-[#083F92] hover:opacity-80 transition-opacity focus:outline-none w-fit"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
              <span className="font-poppins font-medium text-[18px] leading-[27px]">Back</span>
            </button>
            <h1 className="font-poppins font-bold text-[24px] leading-[36px] text-[#083F92] m-0 break-words [overflow-wrap:anywhere] max-w-[calc(100vw-150px)] md:max-w-[500px]">
              {tournamentTitle}
            </h1>
            {tournament && !canEdit && (
              <p className="font-poppins text-[13px] text-[#8C8C8C] m-0">
                This tournament is {tournament.status}, so it can no longer be edited.
              </p>
            )}
          </div>

          {/* Right Action buttons: Email, Edit & Delete */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Which buttons belong here depends on who is registered, so the
                whole group waits for that rather than changing under the
                pointer. */}
            {isParticipantsLoading ? (
              <>
                {buttonSkeleton}
                {canEdit && buttonSkeleton}
              </>
            ) : (
              <>
            {/* Writing to registered families works in any state — a
                completed tournament may still need a follow-up. */}
            {totalItems > 0 && (
            <button
              onClick={() => router.push(`/tournaments/${id}/email`)}
              className="flex items-center gap-2.5 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[118px] justify-center"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em] pr-1">
                Email
              </span>
            </button>
            )}

            {/* Edit Button */}
            {canEdit && (
            <button
              onClick={() => router.push(`/tournaments/${id}/edit`)}
              className="flex items-center gap-2.5 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[105px] justify-center"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <Edit3 className="w-4 h-4" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em] pr-1">
                Edit
              </span>
            </button>
            )}

            {/* A tournament with anyone registered cannot be deleted — the API
                refuses it — so the button is not offered at all. */}
            {hasParticipantCount && totalItems === 0 && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2.5 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[124px] justify-center"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em] pr-1">
                Delete
              </span>
            </button>
            )}
              </>
            )}
          </div>
        </div>

        {/* Main Details Container Scrollable Wrapper */}
        <div className="w-full bg-white border border-[#DADADA] rounded-[24px] shadow-sm flex flex-col gap-6 p-6 overflow-hidden min-h-[700px]">

          {/* Tournament Details Section Card */}
          <div className="w-full bg-[#083F92]/10 rounded-[12px] p-6 flex flex-col gap-6">
            <h2 className="font-poppins font-bold text-[24px] leading-[36px] text-[#083F92] m-0 border-b border-[#083F92]/10 pb-2">
              Tournament details
            </h2>

            {/* Details Fields Table/Grid */}
            <div className="flex flex-col gap-4 max-w-[900px] w-full">
              {[
                { label: 'Location', value: tournamentDetails.location, icon: MapPin },
                { label: 'Entry fee', value: tournamentDetails.entryFee, icon: DollarSign },
                { label: 'Payment type', value: tournamentDetails.paymentMethod, icon: CreditCard },
                { label: 'Date of Tournament', value: tournamentDetails.date, icon: Calendar },
                ...(tournamentDetails.registrationCutoff !== 'None' ? [{ label: 'Registration cut-off', value: tournamentDetails.registrationCutoff, icon: Clock }] : []),
                { label: 'Division', value: tournamentDetails.division, icon: GitMerge },

              ].map((item, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-start w-full gap-1 sm:gap-0 border-b border-[#083F92]/5 pb-2 sm:pb-0 sm:border-b-0">

                  {/* Left Label column with Icon */}
                  <div className="flex items-center gap-2.5 w-full sm:w-[280px] shrink-0">
                    <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="font-poppins font-medium text-[16px] sm:text-[20px] leading-[30px] text-[#636363]">
                      {item.label}
                    </span>
                  </div>

                  {/* Colon Separator */}
                  <span className="hidden sm:inline font-sans font-medium text-[20px] leading-[27px] text-[#000000] w-[30px] shrink-0 text-center">
                    :
                  </span>

                  {/* Value column */}
                  <span className="font-poppins font-bold text-[16px] sm:text-[20px] leading-[30px] text-[#083F92] break-words [overflow-wrap:anywhere] min-w-0 flex-1 pl-11 sm:pl-0">
                    {item.value}
                  </span>

                </div>
              ))}
            </div>
          </div>

          {/* Registered Players Section Card */}
          <div className="w-full bg-[#083F92]/10 rounded-[12px] p-6 flex flex-col gap-6 relative">

            {/* Header titles + CSV action button */}
            {/* Handed to WinTD before the event is played. */}
            {tournament?.divisions?.length > 0 && !tournament?.resultsPublishedAt ? (
              <WinTdExportCard
                tournamentId={id}
                divisions={tournament.divisions}
              />
            ) : null}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full border-b border-[#083F92]/10 pb-2 gap-4">
              <h2 className="font-poppins font-bold text-[24px] leading-[36px] text-[#083F92] m-0">
                Registered Players ({totalItems})
              </h2>
              <button
                type="button"
                onClick={downloadChecklist}
                disabled={(divisionTab ? (divisionCounts[divisionTab] ?? 0) : totalItems) === 0 || isDownloadingChecklist}
                className="inline-flex h-[40px] w-fit cursor-pointer items-center gap-2 rounded-full bg-[#083F92] px-5 font-poppins text-[13px] font-semibold text-white transition-colors hover:bg-[#062c68] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#083F92]/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                {isDownloadingChecklist
                  ? 'Preparing...'
                  : checklistDivision
                    ? `Download Checklist (${checklistDivision})`
                    : 'Download Checklist'}
              </button>
            </div>

            {/* All, then one tab per division */}
            <div role="tablist" aria-label="Divisions" className="flex flex-wrap gap-2">
              {divisionTabs.map((tab) => {
                const isActive = divisionTab === tab.id;
                return (
                  <button
                    key={tab.id || 'all'}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setDivisionTab(tab.id)}
                    className={`inline-flex min-h-[40px] max-w-full cursor-pointer items-center gap-2 rounded-full px-4 py-2 font-poppins text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#083F92]/40 ${isActive
                      ? 'bg-[#083F92] text-white'
                      : 'bg-white text-[#083F92] hover:bg-[#083F92]/10'
                      }`}
                  >
                    <span className="break-words [overflow-wrap:anywhere] text-left">{tab.label}</span>
                    {hasParticipantCount && (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${isActive ? 'bg-white/20' : 'bg-[#083F92]/10'}`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Inner Sub-Table White Card Container */}
            <div className="w-full bg-white border border-[#DADADA] rounded-[24px] shadow-sm flex flex-col justify-between overflow-hidden relative min-h-[400px]">

              {/* Scrollable Table Area */}
              {/* The list scrolls inside this box, so the details and the
                  heading above stay in place while the roster is read. */}
              <div key={divisionTab || 'all'} className="overflow-auto w-full max-h-[70vh] app-scroll">
                <table className="w-full border-collapse min-w-[960px]">

                  {/* Table Header */}
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#083F92] text-white text-left h-[50px] font-poppins font-semibold text-[13px]">
                      <th className="px-6 py-3 font-semibold w-[120px]">User ID</th>
                      <th className="px-6 py-3 font-semibold w-[120px]">Name</th>
                      <th className="px-6 py-3 font-semibold w-[80px]">Grade</th>
                      <th className="px-6 py-3 font-semibold w-[150px]">Selected Division</th>
                      <th className="px-6 py-3 font-semibold w-[220px]">Team</th>
                      <th className="px-6 py-3 font-semibold w-[70px]">Local</th>
                      <th className="px-6 py-3 font-semibold w-[190px]">Payment</th>
                      <th className="px-6 py-3 font-semibold text-right w-[126px]">Action</th>
                    </tr>
                  </thead>

                  {/* Table Body */}
                  <tbody>
                    {isListLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-8 text-center text-[#636363]">
                          Loading participants...
                        </td>
                      </tr>
                    ) : registeredPlayers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-8 text-center text-[#636363]">
                          {divisionTab ? 'No participants in this division.' : 'No participants found.'}
                        </td>
                      </tr>
                    ) : (
                      registeredPlayers.map((player: any, index: number) => {
                        const isEven = index % 2 !== 0;
                        const userId = player.user?._id;
                        return (
                          <tr
                            key={player._id}
                            className={`h-[50px] border-b border-[#DADADA]/30 font-poppins text-[13px] text-[#636363] ${isEven ? 'bg-[#083F92]/10' : 'bg-white'
                              }`}
                          >
                            <td className="px-6 py-3 font-semibold">{player.playerProfile?.membershipId || 'N/A'}</td>
                            <td className="px-6 py-3 font-semibold text-black max-w-[150px] truncate" title={player.user?.name}>
                              <span className="block truncate">{player.user?.name || 'N/A'}</span>
                              {player.accountDeleted && <DeletedBadge accountId={player.accountId} />}
                            </td>
                            <td className="px-6 py-3 font-semibold text-black">{player.playerProfile?.grade || 'N/A'}</td>
                            <td className="px-6 py-3 font-semibold text-[#083F92] max-w-[190px]">
                              <div className="flex items-center gap-2">
                                <span className="min-w-0 truncate" title={player.division?.name || player.division?.label || 'N/A'}>
                                  {player.division?.name || player.division?.label || 'N/A'}
                                </span>
                                {/* Fixed once results are published. */}
                                {!tournament?.resultsPublishedAt && (
                                  <button
                                    type="button"
                                    onClick={() => setParticipantToMove(player)}
                                    aria-label={`Change division for ${player.user?.name || 'this player'}`}
                                    title="Change division for this tournament"
                                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#083F92] text-white transition-colors hover:bg-[#062c68] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#083F92]/40"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-3 font-semibold text-black max-w-[220px]">
                              <div className="flex items-center gap-2">
                                <span className="min-w-0 truncate" title={player.team?.name}>{player.team?.name || '—'}</span>
                                <button
                                  type="button"
                                  onClick={() => setParticipantToEdit(player)}
                                  aria-label={`Edit team for ${player.user?.name || 'this player'}`}
                                  title="Edit team for this tournament"
                                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#083F92] text-white transition-colors hover:bg-[#062c68] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#083F92]/40"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-3 font-semibold text-black">{player.playerProfile?.rating || '0'}</td>
                            <td className="px-6 py-3">
                              {/* Covered by an organization's code (links to it),
                                  or paid by the parent themselves. */}
                              {player.coupon ? (
                                <Link
                                  href={`/coupons/${player.coupon._id}`}
                                  title={`Registered with code ${player.coupon.code} (${player.coupon.organizationName})`}
                                  className="inline-flex max-w-[170px] items-center gap-1 rounded-full bg-[#FFF4E5] border border-[#FEDF89] px-2.5 py-0.5 text-[11px] font-semibold text-[#B54708] transition-opacity hover:opacity-80"
                                >
                                  <span className="truncate">Coupon: {player.coupon.code}</span>
                                </Link>
                              ) : tournament?.payOnSite ? (
                                <span className="inline-flex items-center rounded-full bg-[#EFF8FF] border border-[#B2DDFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#175CD3]">
                                  Pay on-site
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#E7F6EC] border border-[#A6F4C5] px-2.5 py-0.5 text-[11px] font-semibold text-[#036B26]">
                                  Paid online
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-3 text-right">
                              {/* A deleted account's player has no profile page. */}
                              {player.accountDeleted && player.accountId ? (
                                <Link
                                  href={userAccountHref(player.accountId)}
                                  className="font-semibold underline text-black hover:opacity-80 transition-opacity tracking-[-0.02em]"
                                >
                                  View Account
                                </Link>
                              ) : userId ? (
                                <Link
                                  href={playerProfileHref(userId)}
                                  className="font-semibold underline text-black hover:opacity-80 transition-opacity tracking-[-0.02em]"
                                >
                                  View Profile
                                </Link>
                              ) : (
                                <span className="text-[#919191]">N/A</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>

                </table>
              {!isListLoading && (
                  <InfiniteScrollFooter
                    hasNextPage={Boolean(hasNextPage)}
                    isFetchingNextPage={isFetchingNextPage}
                    fetchNextPage={fetchNextPage}
                    itemCount={registeredPlayers.length}
                    label="participant"
                  />
                )}
              </div>


            </div>

          </div>

        </div>

      </div>

      <ParticipantDivisionDialog
        open={Boolean(participantToMove)}
        onOpenChange={(open) => !open && setParticipantToMove(null)}
        tournamentId={id}
        participantId={participantToMove?._id ?? ''}
        playerName={participantToMove?.user?.name || 'Player'}
      />

      <ParticipantTeamDialog
        open={Boolean(participantToEdit)}
        onOpenChange={(open) => !open && setParticipantToEdit(null)}
        tournamentId={id}
        participantId={participantToEdit?._id ?? ''}
        playerName={participantToEdit?.user?.name || 'Player'}
        currentTeam={participantToEdit?.team ?? null}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Tournament"
        description="Are you sure you want to delete this tournament? This action cannot be undone."
        isLoading={isDeleting}
        onConfirm={() => {
          deleteTournament(id, {
            onSuccess: () => {
              router.push('/tournaments');
            }
          });
        }}
      />

    </PageTransition>
  );
}

