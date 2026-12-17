'use client';

import { useState } from 'react';
import { Check, GitMerge, Loader2, TriangleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  useParticipantDivisions,
  useSetParticipantDivision,
} from '@/features/tournaments/hooks/use-set-participant-division';

interface ParticipantDivisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tournamentId: string;
  /** The tournament entry being edited. */
  participantId: string;
  playerName: string;
}

/**
 * Moves ONE tournament entry to another division. There is no "none" option:
 * every entry belongs to a division.
 */
export function ParticipantDivisionDialog({ open, onOpenChange, ...formProps }: ParticipantDivisionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[500px] rounded-[24px] p-5 sm:p-6 bg-white shadow-xl">
        {/* Mounted only while open, so it starts from the current division each time. */}
        {open && <ParticipantDivisionForm onClose={() => onOpenChange(false)} {...formProps} />}
      </DialogContent>
    </Dialog>
  );
}

function ParticipantDivisionForm({
  onClose,
  tournamentId,
  participantId,
  playerName,
}: Omit<ParticipantDivisionDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const { data, isLoading, isError, refetch } = useParticipantDivisions(tournamentId, participantId);
  const divisions = data?.divisions ?? [];
  const player = data?.player;
  const currentId = data?.currentDivisionId ?? '';

  // Null until the admin picks one, so the current division shows as selected.
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? currentId;
  const selectedDivision = divisions.find((d) => d._id === selected);
  const unchanged = selected === currentId;

  const { mutateAsync: setDivision, isPending: isSaving } = useSetParticipantDivision(tournamentId);

  const handleSave = async () => {
    if (!selectedDivision || unchanged || isSaving) return;
    try {
      await setDivision({ participantId, divisionId: selected });
      onClose();
    } catch {
      // surfaced by the mutation's toast
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="w-[42px] h-[42px] bg-[#083F92]/10 rounded-full flex items-center justify-center text-[#083F92] shrink-0">
          <GitMerge className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <DialogTitle className="font-poppins text-[20px] font-semibold text-[#083F92]">
            Change Division
          </DialogTitle>
          <p className="font-poppins text-[13px] text-[#8C8C8C] break-words [overflow-wrap:anywhere]">
            {playerName}
            {player ? ` · Grade ${player.grade || 'not set'} · Local ${player.rating}` : ''}
          </p>
        </div>
      </div>

      <div
        role="alert"
        className="mt-4 flex gap-3 rounded-[12px] border border-[#F5B971] bg-[#FFF4E5] p-3.5"
      >
        <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B54708]" />
        <p className="font-poppins text-[13px] leading-[19px] text-[#7A3F00]">
          If you have already downloaded WinTD files or the checklist for this tournament, download them
          again after saving. The old ones still show the previous division.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-[#083F92]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : isError ? (
        <div className="py-8 text-center">
          <p className="font-poppins text-[13px] text-[#636363]">The divisions could not be loaded.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 h-[40px] cursor-pointer rounded-full bg-[#083F92] px-5 font-poppins text-[13px] font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="mt-4 flex max-h-[300px] flex-col gap-2 overflow-y-auto pr-1" role="radiogroup" aria-label="Division">
          {divisions.map((division) => {
            const active = selected === division._id;
            return (
              <button
                key={division._id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={isSaving}
                onClick={() => setPicked(division._id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left transition-colors ${
                  active ? 'border-[#083F92] bg-[#083F92]/10' : 'border-[#DADADA] bg-white hover:bg-[#083F92]/5'
                }`}
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-poppins text-[14px] font-semibold text-[#083F92] break-words [overflow-wrap:anywhere]">
                    {division.name}
                    {division._id === currentId ? (
                      <span className="ml-2 font-medium text-[#8C8C8C]">(current)</span>
                    ) : null}
                  </span>
                  {division.criteria ? (
                    <span className="font-poppins text-[12px] text-[#636363]">{division.criteria}</span>
                  ) : null}
                  {!division.eligible ? (
                    <span className="font-poppins text-[12px] font-medium text-[#B54708]">
                      Player no longer meets these rules
                    </span>
                  ) : null}
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-[#083F92]" />}
              </button>
            );
          })}
          {divisions.every((division) => division._id === currentId) ? (
            <p className="py-3 text-center font-poppins text-[13px] text-[#8C8C8C]">
              This player is not eligible for any other division.
            </p>
          ) : null}
        </div>
      )}

      <div className="mt-5 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="h-[44px] px-5 rounded-[100px] border border-[#DADADA] font-poppins text-[13px] font-medium text-[#636363] hover:bg-black/5 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!selectedDivision || unchanged || isSaving}
          className="h-[44px] px-6 rounded-[100px] bg-[#083F92] font-poppins text-[14px] font-semibold text-white shadow-sm hover:bg-[#062c68] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          {isSaving
            ? 'Saving...'
            : 'Save Division'}
        </button>
      </div>
    </>
  );
}
