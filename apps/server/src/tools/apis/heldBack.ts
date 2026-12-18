// What the imports and the ISRC lookups wait for: the quota of Spotify, or
// the request budget of the instance
export const WAIT_REASONS = ["quota", "budget"] as const;
export type WaitReason = (typeof WAIT_REASONS)[number];

interface Wait {
  reason: WaitReason;
  retryAt: Date;
  // How the wait ends, for the logs
  resumesWhen: string;
}

// The requests are held back until retryAt: the work that sends them waits
// for it and asks again then, rather than failing or taking an answer for
// missing
export class HeldBackError extends Error implements Wait {
  public readonly reason: WaitReason;
  public readonly retryAt: Date;
  public readonly resumesWhen: string;

  constructor(message: string, { reason, retryAt, resumesWhen }: Wait) {
    super(message);
    this.reason = reason;
    this.retryAt = retryAt;
    this.resumesWhen = resumesWhen;
  }
}
