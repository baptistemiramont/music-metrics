import { QuotaExceededError } from "../apis/queueHttpClient";
import { logger } from "../logger";
import { wait } from "../retry";

const RESUME_MARGIN_MS = 5 * 1000;
// A single timer would not count the time the computer spends asleep and
// would resume hours late: the clock is checked at this interval instead.
const CLOCK_CHECK_MS = 5 * 60 * 1000;

// Spotify quotas reset after hours: the import waits for it and resumes where
// it stopped instead of failing.
export async function waitForQuota<T>(fn: () => Promise<T>): Promise<T> {
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof QuotaExceededError)) {
        throw error;
      }
      logger.warn(
        `Import paused until ${error.retryAt.toISOString()}, when the Spotify quota for /${error.bucket} resets`,
      );
      const resumeAt = error.retryAt.getTime() + RESUME_MARGIN_MS;
      while (Date.now() < resumeAt) {
        await wait(Math.min(CLOCK_CHECK_MS, resumeAt - Date.now()));
      }
    }
  }
}
