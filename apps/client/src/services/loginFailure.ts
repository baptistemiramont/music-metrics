export type LoginFailure =
  | { reason: "quota"; until: Date }
  | { reason: "refused" }
  | { reason: "failed" };

// From the address the server sends back to when Spotify did not complete the
// login: the login page then says why instead of sending to Spotify again.
export function readLoginFailure(
  params: URLSearchParams,
  now = new Date(),
): LoginFailure | null {
  const error = params.get("error");
  if (!error) {
    return null;
  }
  const until = new Date(params.get("until") ?? "");
  if (error === "quota" && !Number.isNaN(until.getTime())) {
    // The page opened again past the quota logs in as usual.
    return until > now ? { reason: "quota", until } : null;
  }
  return { reason: error === "refused" ? "refused" : "failed" };
}
