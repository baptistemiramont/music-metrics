import { QuotaExceededError } from "../apis/queueHttpClient";
import { logger } from "../logger";
import { wait } from "../retry";

const RESUME_MARGIN_MS = 5 * 1000;
// A single timer would not count the time the computer spends asleep and
// would resume hours late: the clock is checked at this interval instead.
const CLOCK_CHECK_MS = 5 * 60 * 1000;

interface QuotaWait {
  // Cuts the wait short, with its reason.
  signal?: AbortSignal;
  // Told when the wait starts, with its end, and when it is over.
  onWaitChange?: (until?: Date) => Promise<unknown>;
}

// Spotify quotas reset after hours: the import waits for it and resumes where
// it stopped instead of failing.
export async function waitForQuota<T>(
  fn: () => Promise<T>,
  { signal, onWaitChange }: QuotaWait = {},
): Promise<T> {
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof QuotaExceededError)) {
        throw error;
      }
      logger.warn(
        `Import waiting until ${error.retryAt.toISOString()}, when the Spotify quota for /${error.bucket} resets`,
      );
      const resumeAt = error.retryAt.getTime() + RESUME_MARGIN_MS;
      await onWaitChange?.(new Date(resumeAt));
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
