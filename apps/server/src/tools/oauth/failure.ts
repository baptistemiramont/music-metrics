import { HttpError, QuotaExceededError } from "../apis/queueHttpClient";
import { get } from "../env";

function failureParams(error: unknown): Record<string, string> {
  if (error instanceof QuotaExceededError) {
    return { error: "quota", until: error.retryAt.toISOString() };
  }
  // What Spotify answers an account that is not in the User Management of an
  // application in development mode
  if (error instanceof HttpError && error.status === 403) {
    return { error: "refused" };
  }
  return { error: "failed" };
}

// Back to the login page with the reason, which then does not send to Spotify
// again: with "Remember me", the root of the app would, and the login loops.
export function loginFailureUrl(error: unknown) {
  const params = failureParams(error);
  return `${get("CLIENT_ENDPOINT")}/login?${new URLSearchParams(params)}`;
}
