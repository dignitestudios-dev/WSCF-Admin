'use client';

import { Suspense } from 'react';
import OldRatingFile from './_components/old-rating-file';

/** Search and the status tab live in the URL, which needs this boundary to build. */
export default function OldRatingFilePage() {
  return (
    <Suspense fallback={null}>
      <OldRatingFile />
    </Suspense>
  );
}
