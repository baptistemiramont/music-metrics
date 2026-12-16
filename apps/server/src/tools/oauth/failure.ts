import { QuotaExceededError } from "../apis/queueHttpClient";
import { get } from "../env";

// Back to the login page with the reason, which then does not send to Spotify
// again: with "Remember me", the root of the app would, and the login loops.
export function loginFailureUrl(error: unknown) {
  const params: Record<string, string> =
    error instanceof QuotaExceededError
      ? { error: "quota", until: error.retryAt.toISOString() }
      : { error: "failed" };
  return `${get("CLIENT_ENDPOINT")}/login?${new URLSearchParams(params)}`;
}
