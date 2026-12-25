'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useDeleteAccount, useDeletionWarnings } from '@/features/users/hooks/use-users';
import { toast } from '@/lib/toast';

const counted = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

interface DeleteAccountDialogProps {
  /** Null keeps the dialog closed. */
  account: { _id: string; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteAccountDialog({ account, onClose, onDeleted }: DeleteAccountDialogProps) {
  const [reason, setReason] = useState('');
  const warnings = useDeletionWarnings(account?._id ?? null);
  const remove = useDeleteAccount();

  const close = () => {
    setReason('');
    onClose();
  };

  const submit = () => {
    if (!account) return;
    remove.mutate(
      { id: account._id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Account moved to Trash');
          close();
          onDeleted?.();
        },
        onError: (error) => {
          const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
          toast.error(message ?? 'Could not delete this account');
        },
      }
    );
  };

  const data = warnings.data;

  return (
    <ConfirmDialog
      open={Boolean(account)}
      onOpenChange={(open) => !open && close()}
      title="Delete account"
      description={`${account?.name ?? 'This person'} will be signed out and moved to Trash. You can restore the account for 3 days, unless the email is used to sign up again.`}
      confirmText="Delete"
      loadingText="Deleting..."
      icon={Trash2}
      isLoading={remove.isPending}
      onConfirm={submit}
    >
      <div className="flex w-full flex-col gap-3">
        {warnings.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : warnings.isError ? (
          <p className="m-0 text-[13px] text-[#CE2D32]">Could not check this account for memberships and tournament entries.</p>
        ) : data ? (
          <div className="rounded-md bg-[#F4F4F4] p-3 text-[13px] text-[#181818]">
            <p className="m-0">{counted(data.players, 'player', 'players')} will be removed with this account.</p>
            {(data.activeMemberships > 0 || data.upcomingEntries > 0) && (
              <p className="m-0 mt-1 font-semibold text-[#CE2D32]">
                {[
                  data.activeMemberships > 0 && counted(data.activeMemberships, 'has an active membership', 'have active memberships'),
                  data.upcomingEntries > 0 && counted(data.upcomingEntries, 'is entered in an upcoming tournament', 'are entered in upcoming tournaments'),
                ]
                  .filter(Boolean)
                  .join(' and ')}
                . Nothing is refunded automatically.
              </p>
            )}
          </div>
        ) : null}
        <div>
          <label htmlFor="delete-reason" className="mb-1 block text-sm font-medium text-gray-700">
            Reason (optional)
          </label>
          <textarea
            id="delete-reason"
            className="min-h-[80px] w-full resize-none rounded-md border border-gray-300 p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]"
            placeholder="Kept in the log. It is not sent to the person."
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
      </div>
    </ConfirmDialog>
  );
}
