'use client';

import { Suspense } from 'react';
import Revenue from './_components/revenue';
import { RevenueGate } from './_components/revenue-gate';

/**
 * Deliberately not linked from anywhere: it is opened by typing `/revenue`.
 *
 * The date range, tab and filters live in the URL, and `useSearchParams` cannot
 * be prerendered without this boundary.
 */
export default function RevenuePage() {
  return (
    <RevenueGate>
      <Suspense fallback={null}>
        <Revenue />
      </Suspense>
    </RevenueGate>
  );
}
