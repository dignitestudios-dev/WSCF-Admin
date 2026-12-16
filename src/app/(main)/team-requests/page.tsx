import { Suspense } from 'react';
import TeamRequests from './_components/team-requests';

/** The list reads its tab from the address, which needs this boundary to build. */
export default function TeamRequestsPage() {
  return (
    <Suspense fallback={null}>
      <TeamRequests />
    </Suspense>
  );
}
