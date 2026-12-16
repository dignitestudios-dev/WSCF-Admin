/** The API's own words for why a decision was refused. */
export const decisionError = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } }).response?.data?.message ??
  'Could not save the decision';
