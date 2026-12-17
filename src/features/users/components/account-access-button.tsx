'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Ban, ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAccountAccess } from '@/features/users/hooks/use-users';
import { toast } from '@/lib/toast';

/** Suspends an account, or restores it, from a page other than the account's own. */
export function AccountAccessButton({ userId, name, suspended }: { userId: string; name: string; suspended: boolean }) {
  const queryClient = useQueryClient();
  const { suspend, reinstate } = useAccountAccess(userId);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');

  const close = () => {
    setOpen(false);
    setReason('');
  };

  const submit = () => {
    (suspended ? reinstate : suspend).mutate(reason.trim(), {
      onSuccess: () => {
        toast.success(suspended ? 'Access restored' : 'Account suspended');
        close();
        // The page showing this button holds the account's status too.
        queryClient.invalidateQueries();
      },
      onError: (error) => {
        const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
        toast.error(message ?? 'Could not change this account');
      },
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-fit cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold ${
          suspended ? 'border-[#083F92] text-[#083F92]' : 'border-[#CE2D32] text-[#CE2D32]'
        }`}
      >
        {suspended ? <ShieldCheck className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
        {suspended ? 'Restore access' : 'Suspend account'}
      </button>
      {suspended && <span className="text-[13px] font-semibold text-[#CE2D32]">This account is suspended</span>}

      <ConfirmDialog
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
        title={suspended ? 'Restore access' : 'Suspend account'}
        description={
          suspended
            ? `${name} will be able to sign in again, and will be emailed.`
            : `${name} will be signed out of every device, will see your reason, and will be emailed it.`
        }
        confirmText={suspended ? 'Restore access' : 'Suspend'}
        loadingText={suspended ? 'Restoring...' : 'Suspending...'}
        tone={suspended ? 'primary' : 'danger'}
        icon={suspended ? ShieldCheck : Ban}
        isLoading={suspend.isPending || reinstate.isPending}
        confirmDisabled={reason.trim().length < 3}
        onConfirm={submit}
      >
        <label className="mt-4 block w-full text-left">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            {suspended ? 'Reason for restoring access *' : 'Reason for suspending *'}
          </span>
          <textarea
            className="min-h-[100px] w-full resize-none rounded-md border border-gray-300 p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#083F92]"
            placeholder="This is shown to the person and kept in the log..."
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
      </ConfirmDialog>
    </div>
  );
}
