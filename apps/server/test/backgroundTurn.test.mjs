import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { BudgetUsedUpError, HeldBackError, createBackgroundTurn } =
  await importBuilt("./test/backgroundTurn.entry.ts");

const DAY = 24 * 60 * 60 * 1000;

// A clock that moves only by the waits it was asked, once each is over, and
// keeps them
function fakeClock() {
  const clock = { time: 0, waits: [] };
  clock.now = () => clock.time;
  clock.sleep = async (ms) => {
    clock.waits.push(ms);
    await new Promise((resolve) => setImmediate(resolve));
    clock.time += ms;
  };
  return clock;
}

// The requests of the last 24 hours as the budget counts them, the same at
// each reading unless the test changes them, and the readings
function fakeUsage(usage) {
  const reader = async () => {
    reader.readings += 1;
    return { freedAt: null, ...reader.usage };
  };
  reader.usage = usage;
  reader.readings = 0;
  return reader;
}

describe("the turn of the imports and the ISRC lookups", () => {
  it("lets the first request leave at once, the next one a day divided by 90% of the budget later", async () => {
    const clock = fakeClock();
    const turn = createBackgroundTurn(
      fakeUsage({ budget: 4500, used: 0, background: 0 }),
      clock,
    );

    await turn();
    await turn();

    // 4050 requests spread over the day
    assert.deepEqual(clock.waits, [DAY / 4050]);
  });

  it("spreads 90% of what the other sources leave of the budget", async () => {
    const clock = fakeClock();
    const turn = createBackgroundTurn(
      // 600 of the recording of the listens, the logins and the pages
      fakeUsage({ budget: 4500, used: 1000, background: 400 }),
      clock,
    );

    await turn();
    await turn();

    // 90% of 3900
    assert.deepEqual(clock.waits, [DAY / 3510]);
  });

  it("stops once the budget is used up, until requests leave the 24 hours", async () => {
    const freedAt = new Date(5 * 60 * 60 * 1000);
    const turn = createBackgroundTurn(
      fakeUsage({ budget: 4500, used: 4500, background: 4000, freedAt }),
      fakeClock(),
    );

    const stopped = await turn().catch((error) => error);

    assert.ok(stopped instanceof BudgetUsedUpError);
    // Waited for as the quota is, by the imports and the lookups
    assert.ok(stopped instanceof HeldBackError);
    assert.equal(stopped.reason, "budget");
    assert.equal(stopped.retryAt.getTime(), freedAt.getTime());
  });

  it("stops once the budget is used up, and looks again a minute later when it does not know until when", async () => {
    const clock = fakeClock();
    clock.time = 1000;
    const turn = createBackgroundTurn(
      fakeUsage({ budget: 4500, used: 4500, background: 0 }),
      clock,
    );

    const stopped = await turn().catch((error) => error);

    assert.ok(stopped instanceof BudgetUsedUpError);
    assert.equal(stopped.retryAt.getTime(), 1000 + 60 * 1000);
  });

  it("reads the budget again every minute of a long wait", async () => {
    const clock = fakeClock();
    // 54 requests left for the day: one every 27 minutes
    const usage = fakeUsage({ budget: 500, used: 440, background: 0 });
    const turn = createBackgroundTurn(usage, clock);
    await turn();

    const next = turn();
    // The requests of the listens leave the 24 hours meanwhile
    usage.usage = { budget: 500, used: 0, background: 0 };
    await next;

    // A minute at the pace read first, then the rest of a day divided by
    // 450, a minute at most at a time
    assert.deepEqual(clock.waits, [60_000, 60_000, 60_000, 12_000]);
    assert.equal(clock.time, DAY / 450);
  });

  it("stops waiting its turn within a minute once its import is paused", async () => {
    const clock = fakeClock();
    // 54 requests left for the day: one every 27 minutes
    const turn = createBackgroundTurn(
      fakeUsage({ budget: 500, used: 440, background: 0 }),
      clock,
    );
    await turn();
    const pause = new AbortController();

    const next = turn(pause.signal).catch((error) => error);
    pause.abort(new Error("paused"));

    assert.equal((await next).message, "paused");
    assert.deepEqual(clock.waits, [60_000]);
  });

  it("lets the requests of jobs running together leave one turn apart", async () => {
    const clock = fakeClock();
    const turn = createBackgroundTurn(
      fakeUsage({ budget: 4500, used: 0, background: 0 }),
      clock,
    );
    const left = [];

    await Promise.all(
      [1, 2, 3].map(() => turn().then(() => left.push(clock.now()))),
    );

    left.sort((a, b) => a - b);
    assert.equal(left.length, 3);
    assert.ok(left[1] - left[0] >= DAY / 4050);
    assert.ok(left[2] - left[1] >= DAY / 4050);
  });
});
