'use client';

import { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
} from 'lucide-react';
import { SearchInput } from '@/components/ui/search-input';
import Link from 'next/link';
import { playerProfileHref } from '@/features/players/routes';
import { InfiniteScrollFooter } from '@/components/ui/infinite-scroll-footer';
import { useDebounce } from '@/hooks/use-debounce';
import { useInfiniteTournaments } from '@/features/tournaments/hooks/use-tournaments';
import { useInfiniteTournamentParticipants } from '@/features/tournaments/hooks/use-get-tournament-participants';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { CountBadge } from '@/components/ui/count-badge';
import { ChevronDown } from 'lucide-react';
import { tournamentService } from '@/features/tournaments/services/tournament.service';
import { toast } from '@/lib/toast';
import { EmptyState } from '@/components/ui/empty-state';
import { Trophy } from 'lucide-react';
import { useListParams } from '@/hooks/use-list-params';
import { Highlight } from '@/components/ui/highlight';

export default function CurrentEnrolledUsers() {
  const {
    searchInput: searchQuery,
    setSearchInput: setSearchQuery,
    search: debouncedSearchQuery,
  } = useListParams();
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('');
  
  // Tournament Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tournamentSearch, setTournamentSearch] = useState('');
  const debouncedTournamentSearch = useDebounce(tournamentSearch, 500);

  const {
    data: tournamentsData,
    isLoading: isTournamentsLoading,
    hasNextPage: hasMoreTournaments,
    isFetchingNextPage: isFetchingMoreTournaments,
    fetchNextPage: fetchMoreTournaments,
  } = useInfiniteTournaments(debouncedTournamentSearch);
  const tournaments =
    tournamentsData?.pages.flatMap((page) => page.data?.tournaments ?? []) ?? [];

  const {
    data: participantsData,
    isLoading: isParticipantsLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteTournamentParticipants(selectedTournamentId, debouncedSearchQuery);
  const participants: any[] =
    participantsData?.pages.flatMap((page) => page.data?.participants ?? []) ?? [];
  // Nothing to count until a tournament has been picked.
  const totalParticipants = selectedTournamentId
    ? participantsData?.pages[0]?.pagination?.totalItems
    : undefined;

  // In case selectedTournament is not in the current paginated list, we could store it separately.
  // But for now, we'll try to find it, or we could just save its title in state.
  const [selectedTournamentTitle, setSelectedTournamentTitle] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCSV = async () => {
    if (!selectedTournamentId) {
      toast.error('Please select a tournament first.');
      return;
    }
    
    try {
      setIsExporting(true);
      toast.info('Starting export...');
      const blob = await tournamentService.exportTournamentParticipants(selectedTournamentId);
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${selectedTournamentTitle.replace(/\s+/g, '_')}_participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Export completed successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export participants.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectTournament = (id: string, title: string) => {
    setSelectedTournamentId(id);
    setSelectedTournamentTitle(title);
    setIsDialogOpen(false);
  };

  return (
    <div data-fit-screen className="flex flex-col gap-3 w-full h-full font-sans select-none">
      
      {/* Top Title & Action Button Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
        <div className="flex flex-col items-start gap-1">
          <h1 className="font-poppins font-bold sm:text-[30px] text-[28px] sm:leading-[40px] leading-[36px] text-[#083F92] m-0">
            Current Enrolled Users
          </h1>
          <CountBadge
            count={totalParticipants}
            label="participant"
            isLoading={Boolean(selectedTournamentId) && isParticipantsLoading}
            filtered={Boolean(debouncedSearchQuery)}
          />
        </div>

        {/* Export Button */}
        <button 
          onClick={handleExportCSV}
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

      <div className="flex flex-col md:flex-row justify-between gap-4 items-center w-full">
        {/* Search Input Box */}
        <div className="w-full md:w-[350px]">
          <SearchInput
            value={searchQuery}
            onChangeValue={setSearchQuery}
            placeholder="Search by player name, member ID or team"
          />
        </div>
        
        {/* Tournament Selection Button */}
        <div className="w-full md:w-[300px]">
          <button
            onClick={() => setIsDialogOpen(true)}
            className="flex items-center justify-between w-full h-[44px] bg-white border border-[#3D3775] rounded-[24px] px-4 font-normal text-[14px] outline-none hover:bg-black/5 transition-colors"
          >
            <span className={selectedTournamentId ? 'text-[#181818]' : 'text-[#181818]/50'}>
              {selectedTournamentId ? selectedTournamentTitle : 'Select a tournament'}
            </span>
            <ChevronDown className="w-4 h-4 text-[#181818]/50" />
          </button>
        </div>
      </div>

      {/* Table Main Container */}
      <div className="w-full bg-white border border-[#DADADA] rounded-[24px] shadow-sm flex flex-col overflow-hidden flex-1 min-h-[360px]">
        
        {/* Scrollable Table Area */}
        <div className="overflow-auto w-full flex-1 min-h-0 app-scroll">
          <table className="w-full border-collapse">
            
            {/* Table Header */}
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#083F92] text-white text-left h-[50px] font-poppins font-semibold text-[13px]">
                <th className="px-6 py-3 font-semibold w-[100px]">UserId</th>
                <th className="px-6 py-3 font-semibold w-[120px]">Name</th>
                <th className="px-6 py-3 font-semibold w-[80px]">
                  Grade
                </th>
                <th className="px-6 py-3 font-semibold w-[230px]">
                  Team
                </th>
                <th className="px-6 py-3 font-semibold w-[90px]">
                  Local
                </th>
                <th className="px-6 py-3 font-semibold w-[150px]">
                  Selected Division
                </th>
                <th className="px-6 py-3 font-semibold w-[170px]">
                  Tournament
                </th>
                <th className="px-6 py-3 font-semibold text-right w-[126px]">Action</th>
              </tr>
            </thead>
            
            {/* Table Body */}
            <tbody>
              {!selectedTournamentId ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-[#636363] font-poppins">
                    Please select a tournament to view enrolled users.
                  </td>
                </tr>
              ) : isParticipantsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr 
                    key={`skeleton-${i}`} 
                    className={`h-[68px] border-b border-[#EEEEEE] last:border-b-0 ${i % 2 === 1 ? 'bg-[#083F92]/10' : 'bg-white'}`}
                  >
                    <td className="px-6 py-3"><Skeleton className="h-4 w-16" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-12" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-12" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-6 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-6 py-3 text-right">
                      <Skeleton className="h-4 w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : participants.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-[#636363] font-poppins">
                    No participants found.
                  </td>
                </tr>
              ) : (
                participants.map((user: any, idx: number) => {
                  const isAltRow = idx % 2 === 1;
                  const userId = user.user?._id;
                  return (
                    <tr 
                      key={user._id} 
                      className={`h-[68px] border-b border-[#EEEEEE] last:border-b-0 font-poppins font-semibold text-[13px] text-[#636363] transition-colors ${
                        isAltRow ? 'bg-[#083F92]/10 hover:bg-[#083F92]/15' : 'bg-white hover:bg-black/5'
                      }`}
                    >
                      <td className="px-6 py-3 font-semibold select-text">
                        <Highlight
                          text={user.playerProfile?.membershipId || 'N/A'}
                          query={debouncedSearchQuery}
                        />
                      </td>
                      <td className="px-6 py-3 font-bold text-[#636363] select-text max-w-[150px] truncate" title={user.user?.name || 'N/A'}>{user.user?.name || 'N/A'}</td>
                      <td className="px-6 py-3 font-bold text-[#636363] select-text">{user.playerProfile?.grade || 'N/A'}</td>
                      <td className="px-6 py-3 font-medium tracking-[-0.02em] select-text max-w-[230px] truncate" title={user.team?.name || 'N/A'}>
                        <Highlight text={user.team?.name || 'N/A'} query={debouncedSearchQuery} />
                      </td>
                      <td className="px-6 py-3 font-semibold select-text">{user.playerProfile?.rating ?? 0}</td>
                      <td className="px-6 py-3 font-semibold select-text max-w-[150px] truncate" title={user.division?.label || 'N/A'}>{user.division?.label || 'N/A'}</td>
                      <td className="px-6 py-3 font-semibold tracking-[-0.02em] select-text pr-2 max-w-[170px] truncate">
                        {selectedTournamentTitle || 'N/A'}
                      </td>
                      <td className="px-6 py-3 text-right">
                        {userId ? (
                          <Link 
                            href={playerProfileHref(userId)}
                            className="font-semibold tracking-[-0.02em] underline text-[#636363] hover:text-[#083F92] transition-colors"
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
          {selectedTournamentId && !isParticipantsLoading && (
          <InfiniteScrollFooter
          hasNextPage={Boolean(hasNextPage)}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          itemCount={participants.length}
          label="participant"
          />
          )}
        </div>

      </div>


      {/* Tournament Selection Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent 
          showCloseButton={true} 
          className="sm:max-w-[700px] w-[90vw] max-h-[90vh] overflow-hidden bg-white rounded-[12px] p-0 border-none shadow-2xl flex flex-col"
        >
          <div className="p-6 sm:p-8 flex flex-col gap-6 h-full max-h-[90vh]">
            <DialogTitle className="font-general-sans font-semibold text-[24px] leading-[32px] text-[#181818] m-0">
              Select a Tournament
            </DialogTitle>
            
            <div className="w-full shrink-0">
              <SearchInput
                value={tournamentSearch}
                onChangeValue={setTournamentSearch}
                placeholder="Search by tournament name"
              />
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto min-h-[300px] flex-1 app-scroll">
              {isTournamentsLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`skel-${i}`} className="flex items-center justify-between gap-4 p-4 bg-[#083F92]/5 rounded-[12px] w-full">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-24 shrink-0" />
                  </div>
                ))
              ) : tournaments.length === 0 ? (
                <EmptyState icon={Trophy} title="No tournaments yet" description="Tournaments you create will be listed here." />
              ) : (
                tournaments.map((t: any) => (
                  <div 
                    key={t._id} 
                    onClick={() => handleSelectTournament(t._id, t.title)}
                    className="flex items-center justify-between gap-4 p-4 bg-[#083F92]/5 hover:bg-[#083F92]/10 rounded-[12px] cursor-pointer transition-colors border border-transparent hover:border-[#083F92]/20 w-full overflow-hidden"
                  >
                    <span className="font-poppins font-semibold text-[15px] text-[#083F92] truncate flex-1 min-w-0" title={t.title}>
                      <Highlight text={t.title} query={debouncedTournamentSearch} />
                    </span>
                    <span className="text-[13px] text-[#636363] font-medium shrink-0 whitespace-nowrap">
                      {t.date ? new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : 'N/A'}
                    </span>
                  </div>
                ))
              )}

              {!isTournamentsLoading && (
                <InfiniteScrollFooter
                  hasNextPage={Boolean(hasMoreTournaments)}
                  isFetchingNextPage={isFetchingMoreTournaments}
                  fetchNextPage={fetchMoreTournaments}
                  itemCount={tournaments.length}
                  label="tournament"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
