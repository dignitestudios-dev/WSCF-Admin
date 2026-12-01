import type { RevenueFigures } from '../services/revenue.service';

/**
 * The three ways money is paid, named and coloured once so the totals, charts
 * and tables all say the same thing. The colours are checked to stay distinct
 * for colour-blind readers.
 */
export const METHODS = [
  { key: 'online', label: 'Online (PayPal)', color: '#2a78d6' },
  { key: 'coupon', label: 'Coupons', color: '#eb6834' },
  { key: 'onSite', label: 'Pay on-site', color: '#1baf7a' },
] as const;

/** One organization's coupon money, split by whether it has paid WSCF yet. */
export const COUPON_STATES = [
  { key: 'paid', label: 'Paid to you', color: '#6250d6' },
  { key: 'owed', label: 'Still to pay you', color: '#eb6834' },
] as const;

const sum = (...amounts: number[]) =>
  amounts.reduce((cents, amount) => cents + Math.round(amount * 100), 0) / 100;

/**
 * What a set of figures means to a reader. Refunded and on-hold money is not
 * part of the total.
 */
export function splitByMethod(figures: RevenueFigures) {
  const online = figures.paypal.amount;
  const couponPaid = figures.couponPaid.amount;
  const couponOwed = sum(figures.unbilled.amount, figures.invoiced.amount);
  const coupon = sum(couponPaid, couponOwed);
  const onSite = figures.onSite.amount;

  return {
    online,
    coupon,
    couponPaid,
    couponOwed,
    onSite,
    total: sum(online, coupon, onSite),
    /** Money actually in hand: PayPal, plus what organizations have paid. */
    received: figures.received.amount,
  };
}
