import { Suspense } from 'react';
import TournamentEmail from './_components/tournament-email';

// Not in the navigation: reached from a tournament's page, or straight after
// saving a new date for it.
export default function TournamentEmailPage() {
  return (
    <Suspense>
      <TournamentEmail />
    </Suspense>
  );
}
