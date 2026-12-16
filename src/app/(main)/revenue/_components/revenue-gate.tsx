'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { revenueLock, revenueService } from '@/features/revenue/services/revenue.service';
import { PasswordInput } from '@/components/ui/password-input';

/**
 * Asks for the page password before showing anything. This screen is only the
 * door: the server is what refuses revenue data without the right password.
 */
export function RevenueGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  // Leaving the page forgets the key and the figures that were loaded with it.
  useEffect(
    () => () => {
      revenueLock.close();
      queryClient.removeQueries({ queryKey: ['revenue'] });
    },
    [queryClient]
  );

  const unlock = async (event: FormEvent) => {
    event.preventDefault();
    if (!password || isChecking) return;

    setIsChecking(true);
    setError('');
    try {
      const key = await revenueService.unlock(password);
      queryClient.removeQueries({ queryKey: ['revenue'] });
      revenueLock.open(key, () => {
        revenueLock.close();
        setIsOpen(false);
        setError('Your access timed out. Enter the password again.');
      });
      setPassword('');
      setIsOpen(true);
    } catch (failure) {
      const message = (failure as { response?: { data?: { message?: string } } }).response?.data
        ?.message;
      setError(message || 'Could not check the password. Please try again.');
    } finally {
      setIsChecking(false);
    }
  };

  if (isOpen) return children;

  return (
    <div className="flex flex-1 items-center justify-center py-10">
      <form
        onSubmit={unlock}
        className="flex w-full max-w-[380px] flex-col gap-4 rounded-[16px] border border-[#DADADA] bg-white p-6 font-poppins shadow-sm"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#083F92]/10">
            <Lock className="h-7 w-7 text-[#083F92]" aria-hidden="true" />
          </span>
          <h1 className="m-0 text-[22px] font-bold text-[#083F92]">Revenue</h1>
          <p className="m-0 text-[13px] text-[#636363]">Enter the password to see this page.</p>
        </div>

        <PasswordInput
          aria-label="Revenue password"
          autoComplete="current-password"
          autoFocus
          maxLength={100}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
          className="h-[48px] rounded-full border border-[#083F92] px-4 text-[14px] text-[#151515] outline-none focus-visible:ring-2 focus-visible:ring-[#083F92]/40"
        />

        {error && (
          <p role="alert" className="m-0 text-[13px] text-[#B42318]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!password || isChecking}
          className="h-[48px] cursor-pointer rounded-full bg-[#083F92] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isChecking ? 'Checking...' : 'Open'}
        </button>
      </form>
    </div>
  );
}
