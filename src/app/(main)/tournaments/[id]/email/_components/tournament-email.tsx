'use client';

import { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CalendarClock, Eye, Loader2, PenLine, Send, Users } from 'lucide-react';
import { useGetTournament } from '@/features/tournaments/hooks/use-get-tournament';
import { useTournamentEmailRecipients } from '@/features/tournaments/hooks/use-tournament-email-recipients';
import { usePreviewTournamentEmail } from '@/features/tournaments/hooks/use-preview-tournament-email';
import { useSendTournamentEmail } from '@/features/tournaments/hooks/use-send-tournament-email';
import { RichTextEditor } from '@/features/tournaments/components/rich-text-editor';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { cn } from '@/lib/utils';

const SUBJECT_MAX = 150;

// Tournament dates are calendar days stored at UTC midnight; read them in UTC
// or they show a day early in Wisconsin.
const formatDay = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'TBA';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface TournamentSummary {
  title: string;
  date?: string;
  location?: string;
}

/** The starting text after a reschedule. Everything in it can be edited. */
const rescheduleDraft = (tournament: TournamentSummary, previousDate: string) => {
  const title = escapeHtml(tournament.title);
  const location = tournament.location ? ` at ${escapeHtml(tournament.location)}` : '';
  return {
    subject: `${tournament.title} has been rescheduled`,
    message: [
      '<p>Dear families,</p>',
      `<p><strong>${title}</strong>${location} has been rescheduled from <strong>${formatDay(previousDate)}</strong> to <strong>${formatDay(tournament.date)}</strong>.</p>`,
      '<p>Your registration and division stay the same, so there is nothing you need to do.</p>',
      '<p>If you have any questions, please contact us at the address below.</p>',
      '<p>Thank you,<br>Wisconsin Scholastic Chess Federation</p>',
    ].join(''),
  };
};

export default function TournamentEmail() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;

  const { data: tournamentResponse, isLoading } = useGetTournament(id);
  const tournament: TournamentSummary | undefined = tournamentResponse?.data?.tournament;

  const previousDate = searchParams.get('reason') === 'rescheduled' ? searchParams.get('previous') : null;

  return (
    <div className="flex-1 h-[calc(100vh-2rem)] bg-white rounded-[24px] shadow-sm flex flex-col relative overflow-hidden m-4 ml-0">
      <div className="flex-none px-10 py-8 border-b border-[#DADADA]/50 flex items-center gap-4">
        <button
          onClick={() => router.push(`/tournaments/${id}`)}
          aria-label="Back to tournament"
          className="w-10 h-10 rounded-full bg-[#083F92]/5 hover:bg-[#083F92]/10 flex items-center justify-center transition-colors shadow-xs group"
        >
          <ArrowLeft className="w-5 h-5 text-[#083F92] group-hover:-translate-x-0.5 transition-transform" />
        </button>
        <div className="min-w-0">
          <h1 className="font-poppins font-semibold text-[32px] leading-[43px] text-[#181818] tracking-tight">
            Email registered players
          </h1>
          <p className="text-[14px] font-poppins text-[#565656] mt-1 break-words [overflow-wrap:anywhere]">
            {tournament?.title ?? 'Tournament'}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-10 py-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#083F92]" />
          </div>
        ) : !tournament ? (
          <div className="flex justify-center py-20 text-[#181818]/60 font-poppins">Tournament not found</div>
        ) : (
          // Mounted only once the tournament is known, so the reschedule draft
          // is the editor's starting content rather than a late overwrite.
          <Composer
            id={id}
            tournament={tournament}
            initial={previousDate ? rescheduleDraft(tournament, previousDate) : { subject: '', message: '' }}
            previousDate={previousDate}
          />
        )}
      </div>
    </div>
  );
}

function Composer({
  id,
  tournament,
  initial,
  previousDate,
}: {
  id: string;
  tournament: TournamentSummary;
  initial: { subject: string; message: string };
  previousDate: string | null;
}) {
  const router = useRouter();
  const [subject, setSubject] = useState(initial.subject);
  const [message, setMessage] = useState(initial.message);
  const [isMessageEmpty, setIsMessageEmpty] = useState(!initial.message);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [showConfirm, setShowConfirm] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const { data: recipientsResponse, isLoading: isLoadingRecipients } = useTournamentEmailRecipients(id);
  const recipients = recipientsResponse?.data;
  const familyCount = recipients?.familyCount ?? 0;
  const playerCount = recipients?.playerCount ?? 0;

  const preview = usePreviewTournamentEmail(id);
  const { mutate: sendEmail, isPending: isSending } = useSendTournamentEmail(id);

  const subjectError = !subject.trim() ? 'Add a subject' : subject.length > SUBJECT_MAX ? `Keep the subject under ${SUBJECT_MAX} characters` : null;
  const messageError = isMessageEmpty ? 'Write a message' : null;
  const hasNobody = !isLoadingRecipients && familyCount === 0;

  const openPreview = () => {
    setTab('preview');
    if (!isMessageEmpty) preview.mutate(message);
  };

  const requestSend = () => {
    setShowErrors(true);
    if (subjectError || messageError || hasNobody) return;
    setShowConfirm(true);
  };

  const confirmSend = () => {
    sendEmail(
      { subject: subject.trim(), message },
      {
        onSuccess: () => {
          setShowConfirm(false);
          router.push(`/tournaments/${id}`);
        },
      }
    );
  };

  const families = `${familyCount} ${familyCount === 1 ? 'family' : 'families'}`;

  return (
    <div className="flex flex-col gap-6 max-w-[860px] font-poppins">
      {previousDate && (
        <div className="flex items-start gap-3 rounded-[12px] border border-[#F4C77B] bg-[#FFF8EA] px-5 py-4">
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-[#B26B00]" />
          <div className="flex flex-col gap-1 text-[14px] leading-[21px] text-[#5C3B00]">
            <p className="m-0 font-semibold">
              The date moved from {formatDay(previousDate)} to {formatDay(tournament.date)}.
            </p>
            <p className="m-0">
              Registered families have not been told. A message is drafted below — edit it as needed and send it, or{' '}
              <button type="button" onClick={() => router.push(`/tournaments/${id}`)} className="font-semibold underline">
                skip for now
              </button>
              .
            </p>
          </div>
        </div>
      )}

      {/* Recipients */}
      <div className="flex items-center gap-3 rounded-[12px] bg-[#083F92]/5 px-5 py-4">
        <Users className="h-5 w-5 shrink-0 text-[#083F92]" />
        <p className="m-0 text-[14px] text-[#181818]">
          <span className="font-semibold">To: </span>
          {isLoadingRecipients ? (
            'Counting registered players…'
          ) : hasNobody ? (
            'Nobody is registered for this tournament yet, so there is no one to email.'
          ) : (
            <>
              Parents of all registered players — <span className="font-semibold">{families}</span> ({playerCount}{' '}
              {playerCount === 1 ? 'player' : 'players'}). Families with more than one player get one email. You get a copy.
            </>
          )}
        </p>
      </div>

      {/* Subject */}
      <div className="flex flex-col gap-2">
        <label htmlFor="email-subject" className="text-[14px] font-semibold text-[#181818]">
          Subject
        </label>
        <input
          id="email-subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          maxLength={SUBJECT_MAX + 20}
          placeholder="e.g. Important update about the tournament"
          aria-invalid={showErrors && Boolean(subjectError)}
          className={cn(
            'h-12 rounded-[12px] border border-[#DADADA] px-4 text-[15px] text-[#181818] outline-none transition-colors focus:border-[#083F92]',
            showErrors && subjectError && 'border-[#CE2D32]'
          )}
        />
        <div className="flex justify-between text-[12px]">
          <span className="text-[#CE2D32]">{showErrors ? subjectError : ''}</span>
          <span className={cn('text-[#8C8C8C]', subject.length > SUBJECT_MAX && 'text-[#CE2D32]')}>
            {subject.length}/{SUBJECT_MAX}
          </span>
        </div>
      </div>

      {/* Write / Preview */}
      <div className="flex flex-col gap-3">
        <div role="tablist" aria-label="Message" className="flex w-fit gap-1 rounded-[24px] bg-[#083F92]/5 p-1">
          {(
            [
              { key: 'write', label: 'Write', icon: PenLine, onSelect: () => setTab('write') },
              { key: 'preview', label: 'Preview', icon: Eye, onSelect: openPreview },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={item.onSelect}
              className={cn(
                'flex h-9 items-center gap-2 rounded-[20px] px-4 text-[13px] font-semibold transition-colors',
                tab === item.key ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {/* The editor stays mounted while previewing, so its undo history and
            cursor survive a look at the preview. */}
        <div className={cn(tab !== 'write' && 'hidden')}>
          <RichTextEditor
            initialContent={initial.message}
            onChange={(html, empty) => {
              setMessage(html);
              setIsMessageEmpty(empty);
            }}
            placeholder="Write your message to the families…"
            disabled={isSending}
          />
          {showErrors && messageError && <p className="mt-2 text-[12px] text-[#CE2D32]">{messageError}</p>}
        </div>

        {tab === 'preview' && (
          <div className="overflow-hidden rounded-[12px] border border-[#DADADA]">
            <div className="flex flex-col gap-1 border-b border-[#DADADA] bg-[#F7F8FA] px-5 py-3 text-[13px] text-[#565656]">
              <p className="m-0">
                <span className="font-semibold text-[#181818]">From:</span> WSCF
              </p>
              <p className="m-0 break-words [overflow-wrap:anywhere]">
                <span className="font-semibold text-[#181818]">Subject:</span> {subject.trim() || '(no subject)'}
              </p>
            </div>
            {isMessageEmpty ? (
              <p className="m-0 px-5 py-16 text-center text-[14px] text-[#8C8C8C]">Write a message to see the preview.</p>
            ) : preview.isPending || !preview.data ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-7 w-7 animate-spin text-[#083F92]" />
              </div>
            ) : (
              // sandbox with no permissions: the email renders, nothing in it runs.
              <iframe
                title="Email preview"
                sandbox=""
                srcDoc={preview.data.data.html}
                className="block h-[720px] w-full border-0 bg-[#f4f7f9]"
              />
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#DADADA]/60 pt-6">
        <button
          type="button"
          onClick={() => router.push(`/tournaments/${id}`)}
          className="h-12 rounded-[24px] px-6 text-[14px] font-semibold text-[#565656] transition-colors hover:bg-[#083F92]/5"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={requestSend}
          disabled={isSending || isLoadingRecipients || hasNobody}
          className="flex h-12 items-center gap-2 rounded-[24px] bg-[#083F92] px-8 text-[14px] font-semibold text-white shadow-[0px_4px_4px_rgba(8,63,146,0.25)] transition-colors hover:bg-[#083F92]/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Send email
        </button>
      </div>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        tone="primary"
        icon={Send}
        title="Send this email?"
        description={
          <>
            It goes to <strong>{families}</strong> registered for {tournament.title}, and a copy to you. It cannot be
            unsent.
          </>
        }
        confirmText="Send"
        loadingText="Sending..."
        isLoading={isSending}
        onConfirm={confirmSend}
      />
    </div>
  );
}
