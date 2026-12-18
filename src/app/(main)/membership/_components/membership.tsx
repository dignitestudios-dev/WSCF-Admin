'use client';

import { useState } from 'react';
import { 
  FileSpreadsheet,
  IdCard
} from 'lucide-react';
import { SearchInput } from '@/components/ui/search-input';
import Link from 'next/link';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { PageTransition } from '@/components/animations/page-transition';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast';
import { useInfiniteMemberships, useExportMemberships } from '@/features/memberships/hooks/use-memberships';
import { useSendIndividualNotification } from '@/features/notifications/hooks/use-send-notification';
import { Skeleton } from '@/components/ui/skeleton';
import { CountBadge } from '@/components/ui/count-badge';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useListParams } from '@/hooks/use-list-params';
import { useRowLink } from '@/hooks/use-row-link';
import { Highlight } from '@/components/ui/highlight';
import { EmptyState } from '@/components/ui/empty-state';
import { MasterPlayerFileButton } from '@/features/players/components/master-player-file-button';
import { playerProfileHref, userAccountHref } from '@/features/players/routes';
import type { MembershipUser } from '@/features/memberships/services/membership.service';

const notificationSchema = z.object({
  message: z.string().min(4, "Notification text must be at least 4 characters").max(200, "Notification text must not exceed 200 characters"),
});
type NotificationFormData = z.infer<typeof notificationSchema>;

const TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
] as const;

const COLUMNS = ['Member ID', 'Player', 'Grade', 'Team', 'Rating', 'Parent / Coach', 'Purchase Date', 'Status', 'Payment'];

const ratingLabel = (member: MembershipUser) =>
  member.ratingStatus === 'unrated' ? 'Unrated' : member.ratingStatus === 'pending' ? 'Pending' : member.rating;

export default function Membership() {
  const {
    searchInput: searchQuery,
    setSearchInput: setSearchQuery,
    search: debouncedSearchQuery,
    getFilter,
    setFilter,
  } = useListParams();
  const rawStatus = getFilter('status');
  const status = rawStatus === 'active' || rawStatus === 'expired' ? rawStatus : undefined;
  const rowLink = useRowLink();

  const {
    data: membershipsData,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteMemberships(debouncedSearchQuery, status);
  const members = membershipsData?.pages.flatMap((page) => page.data ?? []) ?? [];
  const totalItems = membershipsData?.pages[0]?.pagination?.totalItems;

  const { mutateAsync: exportMemberships, isPending: isExporting } = useExportMemberships();

  const handleExport = async () => {
    try {
      const blob = await exportMemberships();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `memberships_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Memberships exported successfully');
    } catch (error) {
      toast.error('Failed to export memberships');
    }
  };

  const { mutateAsync: sendIndividualNotification, isPending: isSendingNotification } = useSendIndividualNotification();

  // Send Notification modal state
  const [notifyingMember, setNotifyingMember] = useState<MembershipUser | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<NotificationFormData>({
    resolver: zodResolver(notificationSchema),
    defaultValues: { message: '' },
  });

  const messageValue = watch('message');

  const onNotifySubmit = async (data: NotificationFormData) => {
    if (!notifyingMember) return;
    try {
      await sendIndividualNotification({
        // The player's id, not the parent's: a membership belongs to one child, so
        // the message must reach only that child. Sending the account id would
        // put it in every sibling's inbox too. The backend finds the parent's
        // email from the player.
        playerProfileId: notifyingMember.playerProfileId,
        message: data.message.trim()
      });
      setNotifyingMember(null);
      reset({ message: '' });
    } catch (e) {
      // error handled in hook
    }
  };

  return (
    <PageTransition>
      <div data-fit-screen className="flex flex-col gap-3 w-full h-full font-sans select-none">
        
        {/* Top Header & Export Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          
          {/* Left Title + Search pill bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 w-full sm:max-w-[700px]">
            <div className="flex flex-col shrink-0">
              <h1 className="font-poppins font-bold sm:text-[30px] text-[28px] sm:leading-[40px] leading-[36px] text-[#083F92] m-0">
                Members
              </h1>
              <p className="font-poppins font-medium text-[12px] leading-[18px] text-[#787878] m-0">
                Every membership expires on 31st August
              </p>
              <CountBadge
                count={totalItems}
                label="member"
                isLoading={isLoading}
                filtered={Boolean(debouncedSearchQuery) || Boolean(status)}
                className="mt-1.5 self-start"
              />
            </div>
            
            {/* Search Pill Input */}
            <div className="w-full sm:w-auto">
              <SearchInput 
                value={searchQuery} 
                onChangeValue={setSearchQuery} 
                placeholder="Search by player, member ID or parent / coach"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <MasterPlayerFileButton />

            {/* Export CSV Button */}
            <button 
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center gap-2 px-[15px] py-[15px] bg-[#083F92]/10 hover:bg-[#083F92]/15 text-[#000000] rounded-[100px] transition-colors focus:outline-none h-[56px] shadow-sm w-full md:w-[174px] justify-center shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-[42px] h-[42px] bg-[#083F92] rounded-full flex items-center justify-center text-white relative shadow-md shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                {isExporting ? 'Exporting...' : 'Export As CSV'}
              </span>
            </button>
          </div>
        </div>

        <div role="tablist" aria-label="Membership status" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={(status ?? '') === tab.value}
              onClick={() => setFilter('status', tab.value)}
              className={`cursor-pointer rounded-full px-5 py-2 font-poppins text-[13px] font-semibold transition-colors ${
                (status ?? '') === tab.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table Main Container */}
        <div className="w-full bg-white border border-[#DADADA] rounded-[24px] shadow-sm flex flex-col overflow-hidden flex-1 min-h-[360px]">
          
          {/* Scrollable Table Area */}
          <div className="overflow-auto w-full flex-1 min-h-0 app-scroll">
            <table className="w-full border-collapse">
              
              {/* Table Header */}
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#083F92] text-white text-left h-[50px] font-poppins font-semibold text-[13px]">
                  {COLUMNS.map((column) => (
                    <th key={column} className="px-4 py-3 font-semibold whitespace-nowrap">{column}</th>
                  ))}
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="h-[60px] border-b border-[#EEEEEE] bg-white">
                      {[...COLUMNS, 'Action'].map((column) => (
                        <td key={column} className="px-4 py-3"><Skeleton className="h-4 w-[70px]" /></td>
                      ))}
                    </tr>
                  ))
                ) : members.length > 0 ? (
                  members.map((member, idx) => (
                    <tr
                      key={member._id}
                      {...rowLink(playerProfileHref(member.playerProfileId))}
                      className={`h-[60px] cursor-pointer transition-colors hover:bg-[#083F92]/10 border-b border-[#EEEEEE] last:border-b-0 font-poppins font-semibold text-[13px] text-[#636363] ${
                        idx % 2 === 1 ? 'bg-[#F4F4F4]' : 'bg-white'
                      }`}
                    >
                      <td className="px-4 py-3 select-text whitespace-nowrap">
                        <Highlight text={member.membershipId} query={debouncedSearchQuery} />
                      </td>
                      <td className="px-4 py-3 font-bold select-text max-w-[180px]">
                        <span className="block truncate" title={member.name}>
                          <Highlight text={member.name} query={debouncedSearchQuery} />
                        </span>
                        {member.playerStatus === 'inactive' && (
                          <span className="rounded-full bg-[#CE2D32]/10 px-2 py-0.5 text-[10px] text-[#CE2D32]">Inactive</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{member.grade ?? '—'}</td>
                      <td className="px-4 py-3 max-w-[180px] truncate" title={member.team?.name}>{member.team?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-[#083F92] tabular-nums">{ratingLabel(member)}</td>
                      <td className="px-4 py-3 max-w-[160px] truncate" title={member.parentName}>
                        {member.userId ? (
                          <Link href={userAccountHref(member.userId)} className="underline transition-colors hover:text-[#083F92]">
                            <Highlight text={member.parentName} query={debouncedSearchQuery} />
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {new Date(member.purchaseDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] capitalize ${
                            member.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-[#CE2D32]/10 text-[#CE2D32]'
                          }`}
                        >
                          {member.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {/* A coupon payment names the organization and opens its billing page. */}
                        {member.paymentSource === 'coupon' && member.organization ? (
                          <Link
                            href={`/coupons/${member.organization._id}`}
                            title={`Paid by coupon: ${member.organization.name}`}
                            className="inline-flex max-w-[160px] items-center rounded-full bg-[#FFF4E5] px-2.5 py-0.5 text-[11px] text-[#B54708] transition-opacity hover:opacity-80"
                          >
                            <span className="truncate">Coupon · {member.organization.name}</span>
                          </Link>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-[#E7F6EC] px-2.5 py-0.5 text-[11px] text-[#036B26]">
                            Paid
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          href={playerProfileHref(member.playerProfileId)}
                          className="underline transition-colors hover:text-[#083F92]"
                        >
                          View Profile
                        </Link>
                        {member.status === 'active' && (
                          <>
                            <span className="px-1.5">|</span>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifyingMember(member);
                                reset({ message: '' });
                              }}
                              className="cursor-pointer underline transition-colors hover:text-[#083F92]"
                            >
                              Notify
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={COLUMNS.length + 1}>
                      <EmptyState icon={IdCard} title="No members found" description="Try a different search or tab." />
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
            itemCount={members.length}
            label="member"
            />
            )}
          </div>

        </div>


        {/* Send Notification Dialog */}
        <Dialog open={!!notifyingMember} onOpenChange={(open) => !open && setNotifyingMember(null)}>
          <DialogContent 
            showCloseButton={true}
            className="sm:max-w-[589px] w-[90vw] h-auto min-h-[311px] bg-white rounded-[12px] p-6 sm:p-8 gap-0 border border-[#DADADA]/40 shadow-2xl outline-none"
          >
            <DialogTitle className="font-general-sans font-semibold text-[32px] leading-[43px] text-[#181818] m-0 mb-6">
              Send Notification
            </DialogTitle>
            
            <form onSubmit={handleSubmit(onNotifySubmit)} className="flex flex-col gap-[22px] w-full">
              <div className="flex flex-col gap-[8px] w-full">
                <div className="flex justify-between items-center w-full">
                  <label className="font-general-sans font-medium text-[14px] leading-[19px] text-[#181818] capitalize">
                    Notification Text <span className="text-red-500">*</span>
                  </label>
                  <span className="font-general-sans text-[12px] text-[#808080]">
                    {(messageValue || '').length}/200
                  </span>
                </div>
                <textarea
                  placeholder="Write text here"
                  maxLength={200}
                  className={`w-full h-[90px] bg-white border ${errors.message ? 'border-red-500' : 'border-[#3D3775]'} rounded-[12px] p-4 font-general-sans font-normal text-[14px] leading-[19px] text-[#181818] placeholder:text-[#808080] outline-none resize-none focus:ring-1 ${errors.message ? 'focus:ring-red-500' : 'focus:ring-[#3D3775]'}`}
                  {...register('message')}
                />
                {errors.message && (
                  <p className="text-red-500 text-[12px] mt-[-4px]">{errors.message.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSendingNotification}
                className="w-full h-[48px] bg-[#083F92] hover:bg-[#083F92]/90 rounded-[100px] flex items-center justify-center cursor-pointer transition-colors shadow-sm focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="font-general-sans font-semibold text-[14px] leading-[19px] text-white text-center capitalize">
                  {isSendingNotification ? 'Sending...' : 'Send'}
                </span>
              </button>
            </form>
          </DialogContent>
        </Dialog>

      </div>
    </PageTransition>
  );
}
