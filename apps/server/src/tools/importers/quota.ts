import { WaitReason } from "@music-metrics/contract";

import { HeldBackError } from "../apis/heldBack";
import { logger } from "../logger";
import { wait } from "../retry";

const RESUME_MARGIN_MS = 5 * 1000;
// A single timer would not count the time the computer spends asleep and
// would resume hours late: the clock is checked at this interval instead.
const CLOCK_CHECK_MS = 5 * 60 * 1000;

interface HeldBackWait {
  // Cuts the wait short, with its reason.
  signal?: AbortSignal;
  // Told when the wait starts, with its end and what it waits for, and when
  // it is over.
  onWaitChange?: (until?: Date, reason?: WaitReason) => Promise<unknown>;
}

// Spotify quotas reset after hours, and a request budget used up has room
// again once requests leave its 24 hours: the import waits for them and
// resumes where it stopped instead of failing.
export async function waitWhileHeldBack<T>(
  fn: () => Promise<T>,
  { signal, onWaitChange }: HeldBackWait = {},
): Promise<T> {
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof HeldBackError)) {
        throw error;
      }
      logger.warn(
        `Import waiting until ${error.retryAt.toISOString()}, ${error.resumesWhen}`,
      );
      const resumeAt = error.retryAt.getTime() + RESUME_MARGIN_MS;
      await onWaitChange?.(new Date(resumeAt), error.reason);
      try {
        while (Date.now() < resumeAt) {
          await wait(Math.min(CLOCK_CHECK_MS, resumeAt - Date.now()), signal);
        }
      } finally {
        await onWaitChange?.();
      }
    }
  }
}
