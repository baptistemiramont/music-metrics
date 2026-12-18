// Spotify gives a personal application a small daily quota, which an import
// sending its requests as fast as Spotify answers used up in a few hours, the
// polling of the listens then refused until the next day. One request every
// 25 seconds is about 3500 a day.
const IMPORT_PACE_MS = 25 * 1000;

interface Clock {
  now: () => number;
  sleep: (ms: number) => Promise<unknown>;
}

// Without the wait of tools/retry, which brings the logger and the HTTP
// client along: the tests load this module as it is.
const realClock: Clock = {
  now: Date.now,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

// Spaces requests: each waits its turn, an interval after the one before it,
// in the order they asked for it. A request after a longer pause leaves at
// once.
export function createPace(intervalMs: number, clock: Clock = realClock) {
  let nextTurn = 0;
  return async () => {
    const turn = Math.max(clock.now(), nextTurn);
    nextTurn = turn + intervalMs;
    const waitMs = turn - clock.now();
    if (waitMs > 0) {
      await clock.sleep(waitMs);
    }
  };
}

// Shared by every import running: the quota is the application's, not an
// account's.
export const importPace = createPace(IMPORT_PACE_MS);
