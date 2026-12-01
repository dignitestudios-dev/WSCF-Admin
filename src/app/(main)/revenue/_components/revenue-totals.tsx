import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/features/coupons/utils/format';
import type { RevenueFigures } from '@/features/revenue/services/revenue.service';
import { METHODS, splitByMethod } from '@/features/revenue/utils/methods';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/**
 * The answer to "how much?": one total, the three parts that add up to it, and
 * how much of it is actually in hand.
 */
export function RevenueTotals({ figures }: { figures?: RevenueFigures }) {
  if (!figures) return <Skeleton className="h-[260px] w-full rounded-[16px]" />;

  const split = splitByMethod(figures);
  const couponUses =
    figures.couponPaid.count + figures.unbilled.count + figures.invoiced.count;

  const notes = {
    online: `${plural(figures.paypal.count, 'payment')}. Already received.`,
    coupon: `${plural(couponUses, 'use')}. Organizations have paid ${formatMoney(split.couponPaid)} and still have to pay ${formatMoney(split.couponOwed)}.`,
    onSite: `${plural(figures.onSite.count, 'registration')}. Collected at the venue (estimate).`,
  };

  return (
    <div className="flex flex-col gap-3 font-poppins">
      <div className="rounded-[16px] bg-[#083F92] p-5 text-white">
        <p className="m-0 text-[14px] font-medium">Total (Online + Coupons + Pay on-site)</p>
        <p className="m-0 break-words text-[40px] font-bold leading-[52px]">
          {formatMoney(split.total)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {METHODS.map((method) => (
          <div
            key={method.key}
            className="flex min-w-0 flex-col gap-1 rounded-[16px] border border-t-4 border-[#DADADA] bg-white p-4"
            style={{ borderTopColor: method.color }}
          >
            <span className="text-[14px] font-medium text-[#151515]">{method.label}</span>
            <span className="break-words text-[28px] font-bold leading-9 text-[#083F92]">
              {formatMoney(split[method.key])}
            </span>
            <span className="text-[12px] leading-5 text-[#636363]">{notes[method.key]}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-[16px] bg-[#E7F6EC] p-4 text-[#036B26]">
          <p className="m-0 text-[13px] font-medium">Money you have received</p>
          <p className="m-0 text-[24px] font-bold">{formatMoney(split.received)}</p>
          <p className="m-0 text-[12px]">PayPal payments + coupon money organizations have paid</p>
        </div>
        <div className="rounded-[16px] bg-[#FFF4E5] p-4 text-[#8A3F04]">
          <p className="m-0 text-[13px] font-medium">Organizations still have to pay you</p>
          <p className="m-0 text-[24px] font-bold">{formatMoney(split.couponOwed)}</p>
          <p className="m-0 text-[12px]">
            Not billed yet {formatMoney(figures.unbilled.amount)} · Invoiced, waiting{' '}
            {formatMoney(figures.invoiced.amount)}
          </p>
        </div>
      </div>

      {(figures.refunded.count > 0 || figures.held.count > 0) && (
        <p role="status" className="m-0 rounded-[12px] bg-[#FDECEA] px-4 py-3 text-[13px] text-[#7A1710]">
          Not included in the total:
          {figures.refunded.count > 0 &&
            ` refunded ${formatMoney(figures.refunded.amount)} (${plural(figures.refunded.count, 'record')}).`}
          {figures.held.count > 0 &&
            ` On hold at PayPal ${formatMoney(figures.held.amount)} (${plural(figures.held.count, 'record')}), please check PayPal.`}
        </p>
      )}
    </div>
  );
}
