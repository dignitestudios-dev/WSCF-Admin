'use client';

import { useState } from 'react';
import { Download, Eye, XIcon } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { axiosInstance } from '@/lib/axios';

const LINK_CLASS =
  'inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#083F92]/30 cursor-pointer bg-white px-3 font-poppins text-[13px] font-medium text-[#083F92] transition-colors hover:bg-[#083F92]/10';

/** View and download links for a tournament's published results PDF. */
export function ResultDocumentLinks({
  tournamentId,
  tournamentName,
}: {
  tournamentId: string;
  tournamentName: string;
}) {
  const [isViewing, setIsViewing] = useState(false);
  const url = `/result/${tournamentId}/document`;
  const viewUrl = axiosInstance.getUri({ url });
  const downloadUrl = axiosInstance.getUri({ url, params: { download: true } });

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setIsViewing(true)}
        aria-label={`View results for ${tournamentName}`}
        className={LINK_CLASS}
      >
        <Eye aria-hidden="true" className="h-4 w-4" />
        View results
      </button>
      <a
        href={downloadUrl}
        aria-label={`Download results for ${tournamentName}`}
        className={LINK_CLASS}
      >
        <Download aria-hidden="true" className="h-4 w-4" />
        Download
      </a>

      <Dialog open={isViewing} onOpenChange={setIsViewing}>
        <DialogContent
          showCloseButton={false}
          className="flex h-[92dvh] w-[min(960px,94vw)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none"
        >
          <div className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
            <DialogTitle className="min-w-0 flex-1 truncate font-poppins text-base font-semibold text-[#083F92]">
              {tournamentName} results
            </DialogTitle>
            <a href={downloadUrl} className={LINK_CLASS}>
              <Download aria-hidden="true" className="h-4 w-4" />
              Download
            </a>
            <DialogClose
              aria-label="Close results"
              className="inline-flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#083F92] hover:bg-[#083F92]/10"
            >
              <XIcon aria-hidden="true" className="h-5 w-5" />
            </DialogClose>
          </div>
          <iframe
            src={viewUrl}
            title={`${tournamentName} results`}
            className="min-h-0 w-full flex-1 bg-[#F1F1F6]"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
