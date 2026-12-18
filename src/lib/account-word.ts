/**
 * What to call the account behind a player: a coach's players are managed by
 * the coach, everyone else's by a parent.
 */
export function accountWord(role?: string | null, capitalised = false) {
  const word = role === 'coach' ? 'coach' : 'parent';
  return capitalised ? word[0].toUpperCase() + word.slice(1) : word;
}
