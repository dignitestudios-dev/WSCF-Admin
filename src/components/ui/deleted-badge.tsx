import Link from 'next/link';
import { userAccountHref } from '@/features/players/routes';
import { cn } from '@/lib/utils';

/**
 * Marks history that belongs to a deleted account, so it is never mistaken for
 * a newer account with the same name and email. Opens the old account.
 */
export function DeletedBadge({ at, accountId, className }: { at?: string | null; accountId?: string | null; className?: string }) {
  const date = at ? new Date(at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : null;
  const label = date ? `Deleted ${date}` : 'Deleted account';
  const style = cn(
    'inline-block whitespace-nowrap rounded-full bg-[#CE2D32]/10 px-2 py-0.5 text-[11px] font-semibold text-[#CE2D32]',
    className
  );

  return accountId ? (
    <Link href={userAccountHref(accountId)} onClick={(event) => event.stopPropagation()} className={cn(style, 'hover:underline')}>
      {label}
    </Link>
  ) : (
    <span className={style}>{label}</span>
  );
}
