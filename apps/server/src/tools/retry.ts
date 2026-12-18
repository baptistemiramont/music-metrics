import { HeldBackError } from "./apis/heldBack";
import { logger } from "./logger";

// Cut short by the signal, if any, with its reason.
export const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });

// Once the signal, if any, aborts, no attempt is made again.
export const retryPromise = async <T>(
  fn: () => Promise<T>,
  max: number,
  timeSeconds: number,
  signal?: AbortSignal,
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
      // The quota or the request budget lasts for hours: a retry in a few
      // seconds is refused again.
      if (e instanceof HeldBackError) {
        throw e;
      }
      signal?.throwIfAborted();
      lastError = e;
      logger.error(
        `Retrying crashed promise, ${i + 1}/${max}${
          isLastTry ? "" : `, retrying in ${timeSeconds} seconds...`
        }`,
      );
    }
    if (!isLastTry) {
      await wait(timeSeconds * 1000, signal);
    }
  }
  throw lastError;
};
