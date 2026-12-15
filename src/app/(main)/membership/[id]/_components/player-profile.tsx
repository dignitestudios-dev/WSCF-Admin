'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Edit,
  Ban,
  MapPin,
  Calendar,
  Tag,
  ArrowRight,
  Crown,
  Trophy,
  Star,
  Users as UsersIcon,
  Phone,
  Mail,
  Award,
  UsersRound
} from 'lucide-react';
import { PageTransition } from '@/components/animations/page-transition';
import Link from 'next/link';
import { usePlayer, useDeactivatePlayer, useActivatePlayer } from '@/features/players/hooks/use-players';
import { userAccountHref } from '@/features/players/routes';
import { EditPlayerDialog } from '@/features/players/components/edit-player-dialog';
import { EditPlayerRatingDialog } from '@/features/ratings/components/edit-player-rating-dialog';
import { EditPlayerSigmaDialog } from '@/features/players/components/edit-player-sigma-dialog';
import { AssignTeamDialog } from '@/features/players/components/assign-team-dialog';
import { teamLabel } from '@/features/teams/services/team.service';
import { toast } from '@/lib/toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useInfiniteUserTournamentHistory } from '@/features/tournaments/hooks/use-user-tournament-history';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { CopyButton } from '@/components/ui/copy-button';
import { EmailVerifiedBadge } from '@/components/ui/email-verified-badge';
import { ResultDocumentLinks } from '@/features/results/components/result-document-links';

export default function PlayerProfile() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [activeTab, setActiveTab] = useState<'basic' | 'tournaments'>('basic');
  const [tournamentFilter, setTournamentFilter] = useState<'Upcoming' | 'Completed'>('Upcoming');
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showEditRatingDialog, setShowEditRatingDialog] = useState(false);
  const [showEditSigmaDialog, setShowEditSigmaDialog] = useState(false);
  const [showAssignTeamDialog, setShowAssignTeamDialog] = useState(false);

  const {
    data: historyData,
    isLoading: isLoadingHistory,
    hasNextPage: hasMoreHistory,
    isFetchingNextPage: isFetchingMoreHistory,
    fetchNextPage: fetchMoreHistory,
  } = useInfiniteUserTournamentHistory(id, tournamentFilter.toLowerCase());

  const historyList = historyData?.pages.flatMap((page) => page.data?.history ?? []) ?? [];

  const { data: profile, isLoading } = usePlayer(id);
  // Barring is per player: siblings and the parent's sign-in are untouched.
  const { mutate: deactivatePlayer, isPending: isDeactivating } = useDeactivatePlayer(id);
  const { mutate: activatePlayer, isPending: isActivating } = useActivatePlayer(id);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [deactivationReason, setDeactivationReason] = useState("");

  const executeToggleStatus = () => {
    const isActive = playerStatus === 'active';
    if (isActive) {
      if (!deactivationReason.trim()) {
        toast.error('Please provide a reason for deactivation');
        return;
      }
      deactivatePlayer(deactivationReason, {
        onSuccess: () => {
          toast.success('Player deactivated successfully');
          setShowStatusConfirm(false);
          setDeactivationReason("");
        },
      });
    } else {
      activatePlayer(undefined, {
        onSuccess: () => {
          toast.success('Player activated successfully');
          setShowStatusConfirm(false);
        },
      });
    }
  };
  // The page is about one child. The account underneath is their parent's, and
  // that is where the address, email and guardian details live.
  const account = profile?.account ?? null;

  const playerStatus = profile?.status ?? 'active';

  // Edit rating is only allowed once the player has passed/cleared rating assignment
  const isRatingCleared =
    profile?.ratingStatus === 'assigned' ||
    profile?.ratingStatus === 'unrated' ||
    (profile?.ratingStatus !== 'pending' && (profile?.rating ?? 0) > 0);

  const userData = {
    name: profile?.name || "Loading...",
    email: account?.email || "...",
    // Optional for parents: unverified is a normal, working account.
    emailVerified: account?.isEmailVerified,
    // Issued with the player's first membership; none until then. Never a
    // fragment of the database id, which would read as a real member id.
    userId: profile?.membershipId || (profile ? "Not assigned" : "..."),
    grade: profile?.grade || "N/A",
    team: teamLabel(profile?.team) || "N/A",
    rating: profile?.ratingStatus === 'unrated' ? "Unrated" : (profile?.rating?.toString() || "0"),
    // Optional and often unset, so it reads as a dash rather than an empty gap.
    sigma: profile?.sigma || "N/A",
    city: account?.address?.city || "N/A",
    performance: {
      totalTournaments: profile?.totalTournaments?.toString() || "0",
      currentRating: profile?.ratingStatus === 'unrated' ? "Unrated" : (profile?.rating?.toString() || "0")
    },
    parentDetail: {
      name: account?.parents?.mother?.name || account?.parents?.father?.name || account?.name || "N/A",
      contact: account?.parents?.mother?.phone || account?.parents?.father?.phone || account?.phone || "N/A",
      email: account?.parents?.mother?.email || account?.parents?.father?.email || account?.email || "N/A"
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col gap-6 w-full h-full font-sans select-none pb-12">

        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full pt-4">
          {/* Back button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-[#083F92] hover:opacity-80 transition-opacity focus:outline-none"
          >
            <ChevronLeft className="w-5 h-5 stroke-[3]" />
            <span className="font-poppins font-medium text-[18px] leading-[27px]">Back</span>
          </button>

          {/* Right Action buttons.
              Held back until the player has loaded: until then there is
              nothing to edit and no status to toggle, and a button that acts
              on data it does not have yet is worse than no button. */}
          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {isLoading ? (
              <>
                <Skeleton className="h-[72px] w-[105px] rounded-[100px] shrink-0" />
                <Skeleton className="h-[72px] w-[150px] rounded-[100px] shrink-0" />
              </>
            ) : (
              <>
            {/* Edit Button */}
            <button
              onClick={() => setShowEditDialog(true)}
              className="flex items-center gap-2 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[105px] justify-center shrink-0 cursor-pointer"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <Edit className="w-4 h-4 text-white" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                Edit
              </span>
            </button>

            {/* Assign Team Button */}
            <button
              onClick={() => setShowAssignTeamDialog(true)}
              className="flex items-center gap-2 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm px-5 justify-center shrink-0 cursor-pointer"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <UsersRound className="w-4 h-4 text-white" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                {profile?.team ? 'Change Team' : 'Assign Team'}
              </span>
            </button>

            {/* Edit Rating Button - Only shown if user has cleared rating assignment */}
            {isRatingCleared && (
              <button
                onClick={() => setShowEditRatingDialog(true)}
                className="flex items-center gap-2 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm px-5 justify-center shrink-0 cursor-pointer"
              >
                <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                  <Award className="w-4 h-4 text-white" />
                </div>
                <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                  Edit Rating
                </span>
              </button>
            )}

            {/* Vertical divider */}
            <div className="w-[2px] h-6 bg-[#083F92] shrink-0" />

            {/* Toggle Status Button */}
            {playerStatus === 'active' ? (
              <button
                onClick={() => setShowStatusConfirm(true)}
                disabled={isDeactivating}
                className="flex items-center gap-2 px-[15px] py-[15px] bg-[#CE2D32]/10 hover:bg-[#CE2D32]/15 text-[#CE2D32] rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[150px] justify-center shrink-0 cursor-pointer disabled:opacity-50"
              >
                <div className="w-[42px] h-[42px] bg-[#CE2D32] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                  <Ban className="w-4 h-4 text-white" />
                </div>
                <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                  {isDeactivating ? 'Processing...' : 'Deactivate'}
                </span>
              </button>
            ) : (
              <button
                onClick={() => setShowStatusConfirm(true)}
                disabled={isActivating}
                className="flex items-center gap-2 px-[15px] py-[15px] bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-[100px] transition-colors focus:outline-none h-[72px] shadow-sm w-[130px] justify-center shrink-0 cursor-pointer disabled:opacity-50"
              >
                <div className="w-[42px] h-[42px] bg-emerald-600 rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                  <Star className="w-4 h-4 text-white" />
                </div>
                <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                  {isActivating ? 'Processing...' : 'Activate'}
                </span>
              </button>
            )}
              </>
            )}
          </div>
        </div>

        {/* Outer Banner and Details Container */}
        <div className="w-full bg-[#083F92] rounded-[24px] shadow-md flex flex-col relative min-h-[600px]">

          {/* Blue Top Profile Header Area */}
          <div className="w-full px-6 md:px-12 pt-8 pb-10 flex flex-col md:flex-row gap-6 items-center relative z-10">
            {/* Profile text details & stats grid */}
            <div className="flex flex-col gap-6 flex-1 w-full text-white">
              {/* Title & Email */}
              <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left min-w-0 max-w-full">
                {isLoading ? (
                  <>
                    <Skeleton className="h-9 w-[200px] bg-white/20" />
                    <Skeleton className="h-5 w-[150px] bg-white/20 mt-1" />
                  </>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0 max-w-full">
                      <h1 className="font-poppins font-semibold text-[32px] leading-[38px] text-white m-0 break-words [overflow-wrap:anywhere] min-w-0">
                        {userData.name}
                      </h1>
                      <span className={`px-2.5 py-0.5 rounded-[100px] text-[12px] font-semibold uppercase tracking-wider shrink-0 ${
                        playerStatus === 'active'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-rose-600 text-white shadow-sm'
                      }`}>
                        {playerStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 min-w-0 max-w-full">
                      <span className="select-text font-poppins font-normal text-[14px] leading-[21px] text-[#DBDBDB] break-words [overflow-wrap:anywhere] min-w-0 max-w-full">
                        {userData.email}
                      </span>
                      {account?.email && (
                        <CopyButton
                          value={account.email}
                          what="email"
                          className="text-white/80 hover:bg-white/15 hover:text-white focus-visible:ring-white/60"
                        />
                      )}
                      <EmailVerifiedBadge verified={userData.emailVerified} />
                    </div>
                  </>
                )}
              </div>

              {/* Metadata stats row */}
              <div className="grid grid-cols-2 md:flex md:flex-wrap md:items-center justify-between gap-6 w-full mt-2 select-text ml-0 md:ml-2">

                {/* Stats block - User ID */}
                <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0">
                  <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">UserID</span>
                  <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em] break-words [overflow-wrap:anywhere]">{userData.userId}</span>
                </div>

                {/* Divider Line & Stats block - Grade */}
                <div className="flex items-center md:items-start gap-0 md:gap-3 justify-center md:justify-start min-w-0">
                  <div className="hidden md:block w-[4px] h-[18px] bg-white rounded-full shrink-0" />
                  <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0">
                    <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">Grade</span>
                    <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em] break-words [overflow-wrap:anywhere]">{userData.grade}</span>
                  </div>
                </div>

                {/* Divider Line & Stats block - Team */}
                <div className="flex items-center md:items-start gap-0 md:gap-3 justify-center md:justify-start min-w-0 max-w-[200px] md:max-w-[300px]">
                  <div className="hidden md:block w-[4px] h-[18px] bg-white rounded-full shrink-0" />
                  <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0 max-w-full">
                    <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">Team</span>
                    <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em] break-words [overflow-wrap:anywhere] max-w-full">{userData.team}</span>
                  </div>
                </div>



                {/* Divider Line & Stats block - Sigma */}
                <div className="flex items-center md:items-start gap-0 md:gap-3 justify-center md:justify-start min-w-0">
                  <div className="hidden md:block w-[4px] h-[18px] bg-white rounded-full shrink-0" />
                  <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0">
                    <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">Sigma</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em] break-words [overflow-wrap:anywhere]">{userData.sigma}</span>
                      {!isLoading && (
                        <button
                          type="button"
                          onClick={() => setShowEditSigmaDialog(true)}
                          className="text-white/70 hover:text-white transition-colors cursor-pointer shrink-0"
                          title="Edit Sigma"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Divider Line & Stats block - Rating */}
                <div className="flex items-center md:items-start gap-0 md:gap-3 justify-center md:justify-start">
                  <div className="hidden md:block w-[4px] h-[18px] bg-white rounded-full shrink-0" />
                  <div className="flex flex-col items-center md:items-start text-center md:text-left">
                    <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">Local</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em]">{userData.rating}</span>
                      {isRatingCleared && (
                        <button
                          type="button"
                          onClick={() => setShowEditRatingDialog(true)}
                          className="text-white/70 hover:text-white transition-colors cursor-pointer"
                          title="Edit Rating"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Divider Line & Stats block - City */}
                <div className="flex items-center md:items-start gap-0 md:gap-3 justify-center md:justify-start">
                  <div className="hidden md:block w-[4px] h-[18px] bg-white rounded-full shrink-0" />
                  <div className="flex flex-col items-center md:items-start text-center md:text-left">
                    <span className="font-poppins font-normal text-[12px] leading-[18px] text-white/70">City</span>
                    <span className="font-poppins font-medium text-[16px] leading-[24px] tracking-[-0.02em]">{userData.city}</span>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* White Bottom Content Tab Panel Area (Overlaps Banner) */}
          <div className="w-full bg-white rounded-t-[24px] rounded-b-[20px] flex-1 min-h-[300px] z-20 flex flex-col p-8 gap-8 shadow-inner">

            {/* Tab switch button capsule */}
            <div className="flex items-center w-full max-w-[251px] h-[50px] bg-[#083F92]/10 rounded-[100px] shrink-0">
              <button
                onClick={() => setActiveTab('basic')}
                className={`flex-1 h-full font-poppins text-[14px] leading-[21px] rounded-[100px] flex items-center justify-center transition-all ${activeTab === 'basic'
                  ? 'bg-[#083F92] text-white font-semibold border-[4px] border-white '
                  : 'text-black font-normal hover:bg-black/5'
                  }`}
              >
                Basic Detail
              </button>
              <button
                onClick={() => setActiveTab('tournaments')}
                className={`flex-1 h-full font-poppins text-[14px] leading-[21px] rounded-[100px] flex items-center justify-center transition-all ${activeTab === 'tournaments'
                  ? 'bg-[#083F92] text-white font-semibold border-[4px] border-white '
                  : 'text-black font-normal hover:bg-black/5'
                  }`}
              >
                Tournaments
              </button>
            </div>

            {/* Gray Separator Line Below Switcher */}
            <hr className="w-full border-t-2 border-[#EEEEEE] m-0" />

            {/* TAB CONTENTS */}
            {activeTab === 'basic' ? (
              <div className="flex flex-col gap-8 w-full">

                {/* Performance stats section */}
                <div className="flex flex-col gap-4 w-full">
                  <h3 className="font-poppins font-medium text-[24px] leading-[32px] text-[#292D32] m-0">
                    Performance
                  </h3>

                  {/* Horizontal stats block */}
                  <div className="flex flex-wrap items-center gap-6 w-full mt-2">

                    {/* Stat Item - Total Tournaments */}
                    <div className="flex items-center gap-3">
                      <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                        <Crown className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-poppins font-normal text-[14px] leading-[21px] text-[#797979]">Total Tournaments</span>
                        <span className="font-poppins font-medium text-[20px] leading-[30px] text-[#083F92]">{userData.performance.totalTournaments}</span>
                      </div>
                    </div>

                    {/* Divider Line */}
                    <div className="hidden md:block w-[4px] h-[18px] bg-[#CDCDCD] rounded-full shrink-0" />

                    {/* Stat Item - Current Rating */}
                    <div className="flex items-center gap-3">
                      <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                        <Star className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-poppins font-normal text-[14px] leading-[21px] text-[#797979]">Current Local Rating</span>
                        <div className="flex items-center gap-2">
                          <span className="font-poppins font-medium text-[20px] leading-[30px] text-[#083F92]">{userData.performance.currentRating}</span>
                          {isRatingCleared && (
                            <button
                              type="button"
                              onClick={() => setShowEditRatingDialog(true)}
                              className="text-[#083F92]/70 hover:text-[#083F92] transition-colors p-1 cursor-pointer"
                              title="Edit Rating"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Gray Separator Line */}
                <hr className="w-full border-t border-[#EEEEEE] m-0" />

                {/* Parent/Guardian Details Section */}
                <div className="flex flex-col gap-4 w-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-poppins font-medium text-[24px] leading-[32px] text-[#292D32] m-0">
                      {account?.role === 'coach' ? 'Coach Detail' : 'Parent/Guardian Detail'}
                    </h3>
                    {account && (
                      <Link
                        href={userAccountHref(account._id)}
                        className="font-poppins text-[13px] font-semibold text-[#083F92] underline transition-opacity hover:opacity-80"
                      >
                        {account.role === 'coach' ? 'View coach account' : 'View parent account'}
                      </Link>
                    )}
                  </div>

                  {/* Details stats block */}
                  <div className="flex flex-wrap items-center gap-6 w-full mt-2">

                    {/* Parent detail item - Name */}
                    <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
                      <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                        <UsersIcon className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-poppins font-normal text-[14px] leading-[21px] text-[#797979]">Name</span>
                        <span className="font-poppins font-medium text-[20px] leading-[30px] text-[#083F92] break-words [overflow-wrap:anywhere]">{userData.parentDetail.name}</span>
                      </div>
                    </div>

                    {/* Divider Line */}
                    <div className="hidden md:block w-[4px] h-[18px] bg-[#CDCDCD] rounded-full shrink-0" />

                    {/* Parent detail item - Contact */}
                    <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
                      <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-poppins font-normal text-[14px] leading-[21px] text-[#797979]">Contact No.</span>
                        <span className="font-poppins font-medium text-[20px] leading-[30px] text-[#083F92] break-words [overflow-wrap:anywhere]">{userData.parentDetail.contact}</span>
                      </div>
                    </div>

                    {/* Divider Line */}
                    <div className="hidden md:block w-[4px] h-[18px] bg-[#CDCDCD] rounded-full shrink-0" />

                    {/* Parent detail item - Email */}
                    <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
                      <div className="w-[32px] h-[32px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-poppins font-normal text-[14px] leading-[21px] text-[#797979]">Email</span>
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="select-text min-w-0 font-poppins font-medium text-[20px] leading-[30px] text-[#083F92] break-words [overflow-wrap:anywhere]">{userData.parentDetail.email}</span>
                          {userData.parentDetail.email !== 'N/A' && (
                            <CopyButton value={userData.parentDetail.email} what="email" />
                          )}
                        </span>
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            ) : (
              <div className="flex flex-col gap-6 w-full">
                {/* Tab 2: Tournaments lists */}
                {/* Upcoming/Completed Sub Filter Tabs */}
                <div className="flex items-center gap-2 w-full max-w-[240px] h-[50px] shrink-0">
                  {(['Upcoming', 'Completed'] as const).map((filterVal) => {
                    const isActive = tournamentFilter === filterVal;
                    return (
                      <button
                        key={filterVal}
                        onClick={() => {
                          setTournamentFilter(filterVal);
                        }}
                        className={`px-6 h-[44px] rounded-[100px] border-4 border-[#F4F4F4] font-poppins font-semibold text-[14px] leading-[19px] flex items-center justify-center transition-all ${isActive
                          ? 'bg-[#083F92] text-white border-transparent'
                          : 'bg-white text-black hover:bg-black/5'
                          }`}
                      >
                        {filterVal}
                      </button>
                    );
                  })}
                </div>

                {/* The list scrolls inside this box so the profile header and
                    the tabs above stay on screen. */}
                <div className="w-full max-h-[65vh] overflow-y-auto pr-1 app-scroll">
                <div className="flex flex-col gap-3 w-full">
                  {isLoadingHistory ? (
                    <div className="text-center py-8 text-[#787878] font-poppins">Loading tournaments...</div>
                  ) : historyList.length > 0 ? (
                    historyList.map((t: any) => (
                      <div
                        key={t._id}
                        className="relative w-full min-h-[107px] py-4 md:py-0 bg-white border border-[#083F92]/30 rounded-[12px] shadow-[0px_4px_4px_rgba(0,0,0,0.05)] hover:shadow-[0px_4px_4px_rgba(0,0,0,0.1)] transition-all duration-150 flex flex-col md:flex-row md:items-center justify-between px-6 cursor-pointer gap-4"
                      >
                        <Link
                          href={`/tournaments/${t.tournament?._id || t._id}`}
                          aria-label={`Open ${t.tournament?.title || 'tournament'}`}
                          className="absolute inset-0 rounded-[12px]"
                        />
                        <div className="flex items-start md:items-center gap-4 w-full min-w-0">
                          {/* Chess icon container */}
                          <div className="w-[40px] h-[40px] bg-[#083F92] text-white rounded-full flex items-center justify-center shrink-0">
                            <Crown className="w-5 h-5" />
                          </div>
                          <div className="flex flex-col gap-2 min-w-0 flex-1">
                            <h2 className="font-poppins font-medium text-[16px] md:text-[18px] leading-[24px] md:leading-[27px] text-[#083F92] truncate w-full">
                              {t.tournament?.title || 'Unknown Tournament'}
                            </h2>
                            <div className="flex items-center gap-x-4 gap-y-2 flex-wrap text-[#151515]/90">
                              <div className="flex items-center gap-1.5 shrink-0">
                                <MapPin className="w-4 h-4 text-[#083F92]" />
                                <span className="font-poppins font-normal text-[13px] md:text-[14px] truncate max-w-[200px]" title={t.tournament?.location}>{t.tournament?.location || 'N/A'}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Calendar className="w-4 h-4 text-[#083F92]" />
                                <span className="font-poppins font-normal text-[13px] md:text-[14px]">
                                  {t.tournament?.date ? new Date(t.tournament.date).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'N/A'}
                                </span>
                              </div>
                              {/* <div className="flex items-center gap-1.5 shrink-0">
                                <Tag className="w-4 h-4 text-[#083F92]" />
                                <span className="font-poppins font-normal text-[13px] md:text-[14px]">{t.tournament?.entryFee ? `$${t.tournament.entryFee}` : 'N/A'}</span>
                              </div> */}
                            </div>
                          </div>
                        </div>

                        {/* Action & Badge details */}
                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-x-6 gap-y-3 shrink-0 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 border-neutral-100">
                          {t.tournament?.hasResultsDocument && (
                            <div className="relative z-10">
                              <ResultDocumentLinks
                                tournamentId={t.tournament._id}
                                tournamentName={t.tournament.title}
                              />
                            </div>
                          )}
                          <div className={`w-[89px] h-[38px] rounded-[8px] flex items-center justify-center font-poppins font-medium text-[13px] leading-[18px] ${tournamentFilter === 'Completed'
                            ? 'bg-[#083F92] text-white shadow-sm'
                            : 'bg-[#083F92]/10 text-[#083F92]'
                            }`}>
                            {tournamentFilter}
                          </div>
                          <ArrowRight className="w-6 h-6 text-black/80 hover:translate-x-0.5 transition-transform hidden md:block" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState icon={Trophy} title="Nothing in this status" description="This player has no tournaments here yet." />
                  )}
                </div>
                {!isLoadingHistory && (
                  <InfiniteScrollFooter
                    hasNextPage={Boolean(hasMoreHistory)}
                    isFetchingNextPage={isFetchingMoreHistory}
                    fetchNextPage={fetchMoreHistory}
                    itemCount={historyList.length}
                    label="tournament"
                  />
                )}
                </div>


              </div>
            )}

          </div>

        </div>

      </div>

      <section className="mt-6 flex flex-col gap-4 rounded-[24px] border border-[#DADADA] bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-poppins font-medium text-[24px] leading-[32px] text-[#292D32] m-0">Name history</h2>
          <p className="font-poppins text-[13px] text-[#8C8C8C] m-0">
            Names are used to match ratings, so every change is recorded.
          </p>
        </div>
        {profile?.nameHistory && profile.nameHistory.length > 0 ? (
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {profile.nameHistory.map((change) => (
              <li key={change._id} className="rounded-[12px] border border-[#DADADA] px-5 py-3 font-poppins">
                <span className="block text-[15px] text-[#181818] [overflow-wrap:anywhere]">
                  <span className="text-[#636363] line-through">{change.previousName}</span>
                  {'  →  '}
                  <span className="font-semibold text-[#083F92]">{change.newName}</span>
                </span>
                <span className="mt-1 block text-[13px] text-[#636363]">
                  Changed by {change.changedBy.name || 'unknown'} ({change.changedBy.role}) on{' '}
                  {new Date(change.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: '2-digit',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 font-poppins text-[13px] text-[#8C8C8C]">The name has not been changed.</p>
        )}
      </section>

      <EditPlayerDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        playerId={id}
        player={profile ?? null}
      />

      <EditPlayerRatingDialog
        open={showEditRatingDialog}
        onOpenChange={setShowEditRatingDialog}
        playerId={profile?._id || id}
        playerName={userData.name}
        currentRating={Number(profile?.rating) || 0}
      />

      <AssignTeamDialog
        open={showAssignTeamDialog}
        onOpenChange={setShowAssignTeamDialog}
        playerId={profile?._id || id}
        playerName={userData.name}
        currentTeam={profile?.team ?? null}
      />

      <EditPlayerSigmaDialog
        open={showEditSigmaDialog}
        onOpenChange={setShowEditSigmaDialog}
        playerId={id}
        playerName={userData.name}
        currentSigma={profile?.sigma}
      />

      <ConfirmDialog
        open={showStatusConfirm}
        onOpenChange={(open) => {
          setShowStatusConfirm(open);
          if (!open) setDeactivationReason("");
        }}
        title={playerStatus === 'active' ? 'Deactivate Player' : 'Activate Player'}
        description={
          playerStatus === 'active'
            ? `Are you sure you want to deactivate ${userData.name}? They will not be able to join tournaments.`
            : `Are you sure you want to activate ${userData.name}? They will be able to join tournaments again.`
        }
        confirmText={playerStatus === 'active' ? 'Deactivate' : 'Activate'}
        loadingText={playerStatus === 'active' ? 'Deactivating...' : 'Activating...'}
        tone={playerStatus === 'active' ? 'danger' : 'primary'}
        icon={playerStatus === 'active' ? Ban : Star}
        isLoading={isDeactivating || isActivating}
        confirmDisabled={playerStatus === 'active' && !deactivationReason.trim()}
        onConfirm={executeToggleStatus}
      >
        {playerStatus === 'active' && (
          <div className="mt-4">
            <label className="text-sm font-medium text-gray-700 mb-1 block">Reason for deactivation *</label>
            <textarea
              className="w-full min-h-[100px] p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#083F92] focus:border-transparent resize-none text-sm"
              placeholder="Please provide a reason..."
              value={deactivationReason}
              onChange={(e) => setDeactivationReason(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </PageTransition>
  );
}
