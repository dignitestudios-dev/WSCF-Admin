/** A player's profile sits under Membership. */
export const playerProfileHref = (playerId: string) => `/membership/${playerId}`;

/** A parent's account sits under Users. */
export const userAccountHref = (userId: string) => `/users/${userId}`;
