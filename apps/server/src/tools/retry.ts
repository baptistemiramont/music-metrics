import { QuotaExceededError } from "./apis/queueHttpClient";
import { logger } from "./logger";

export const wait = (ms: number) =>
  new Promise((s) => {
    setTimeout(s, ms);
  });

export const retryPromise = async <T>(
  fn: () => Promise<T>,
  max: number,
  timeSeconds: number,
): Promise<T> => {
  if (max <= 0) {
    throw new Error("Cannot retry 0 times");
  }

  let lastError: Error | undefined;
  for (let i = 0; i < max; i += 1) {
    const isLastTry = i === max - 1;
    try {
      const res = await fn();
      return res;
    } catch (e) {
      // The quota lasts for hours: a retry in a few seconds is refused again.
      if (e instanceof QuotaExceededError) {
        throw e;
      }
      lastError = e;
      logger.error(
        `Retrying crashed promise, ${i + 1}/${max}${
          isLastTry ? "" : `, retrying in ${timeSeconds} seconds...`
        }`,
      );
    }
    if (!isLastTry) {
      await wait(timeSeconds * 1000);
    }
  }
  throw lastError;
};
