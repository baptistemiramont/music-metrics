import { QuotaExceededError } from "../apis/queueHttpClient";
import { logger } from "../logger";
import { wait } from "../misc";

const RESUME_MARGIN_MS = 5 * 1000;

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
      await wait(
        Math.max(0, error.retryAt.getTime() - Date.now()) + RESUME_MARGIN_MS,
      );
    }
  }
}
