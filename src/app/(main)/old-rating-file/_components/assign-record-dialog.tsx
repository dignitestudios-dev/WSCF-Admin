'use client';

import { useState } from 'react';
import { Check, UserPlus } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { accountWord } from '@/lib/account-word';
import { useAssignablePlayers, useAssignRecord } from '@/features/ratings/hooks/use-ratings';
import type { AssignablePlayer, MasterFileRecord } from '@/features/ratings/services/rating.service';

const fullName = (person: { firstName?: string; lastName?: string }) =>
  [person.firstName, person.lastName].filter(Boolean).join(' ');

const currentRating = (player: AssignablePlayer) =>
  player.ratingStatus === 'assigned' ? `Rated ${player.rating}` : 'Unrated';

/** Picks the registered player who should get a free rating-file record. */
export function AssignRecordDialog({
  record,
  onClose,
}: {
  record: MasterFileRecord;
  onClose: () => void;
}) {
  // The full name as on the record; the admin can shorten it if a part was mistyped.
  const [search, setSearch] = useState(fullName(record));
  const [selected, setSelected] = useState<AssignablePlayer | null>(null);
  const debounced = useDebounce(search, 300);
  const { data: players, isLoading, isError } = useAssignablePlayers(debounced, true);
  const { mutate: assign, isPending } = useAssignRecord();

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      tone="primary"
      icon={UserPlus}
      title={`Assign rating ${record.localRating}`}
      description={`From last year's record for ${fullName(record)}. Choose the player who should get it.`}
      confirmText="Assign"
      loadingText="Assigning..."
      isLoading={isPending}
      confirmDisabled={!selected}
      onConfirm={() =>
        selected &&
        assign({ recordId: record._id, playerProfileId: selected._id }, { onSuccess: onClose })
      }
    >
      <div className="flex flex-col gap-3 font-poppins">
        <SearchInput
          value={search}
          onChangeValue={(value) => {
            setSearch(value);
            // A player filtered out of sight must not stay selected.
            setSelected(null);
          }}
          placeholder="Search player name or ID"
          aria-label="Search players"
          containerClassName="w-full!"
        />

        <div role="listbox" aria-label="Players" className="app-scroll flex h-[220px] flex-col gap-1.5 overflow-y-auto">
          {isLoading ? (
            [0, 1, 2].map((key) => <Skeleton key={key} className="h-[52px] w-full shrink-0 rounded-[10px]" />)
          ) : players?.length ? (
            players.map((player) => {
              const active = selected?._id === player._id;
              const holdsThis = player.masterPlayerId === record._id;
              return (
                <button
                  key={player._id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={holdsThis || isPending}
                  onClick={() => setSelected(player)}
                  className={`flex w-full shrink-0 cursor-pointer items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    active ? 'border-[#083F92] bg-[#083F92]/10' : 'border-[#DADADA] hover:bg-[#F5F5F5]'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-[#181818]">
                      {fullName(player)}
                      {player.membershipId ? ` · ${player.membershipId}` : ''}
                    </span>
                    <span className="block truncate text-[12px] text-[#8C8C8C]">
                      {currentRating(player)}
                      {player.userId?.name ? ` · ${accountWord(player.userId.role, true)}: ${player.userId.name}` : ''}
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#083F92]" aria-hidden="true" />}
                </button>
              );
            })
          ) : (
            <p className="m-auto text-center text-[13px] text-[#8C8C8C]">
              {isError ? 'Could not load players.' : 'No player with a membership matches.'}
            </p>
          )}
        </div>

        <p className="min-h-[36px] text-[12px] leading-[18px] text-[#565656]">
          {selected
            ? `${fullName(selected)} (${currentRating(selected)}) will be rated ${record.localRating}. The ${accountWord(selected.userId?.role)} is emailed.${
                selected.masterPlayerId ? ' The record they hold now becomes available.' : ''
              }`
            : 'Only players with a membership are listed.'}
        </p>
      </div>
    </ConfirmDialog>
  );
}
