import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createPace } from "../src/tools/importers/pace.ts";

// A clock that only moves when the test moves it, and the waits it was asked.
function fakeClock() {
  const clock = { time: 0, waits: [] };
  clock.now = () => clock.time;
  clock.sleep = async (ms) => {
    clock.waits.push(ms);
  };
  return clock;
}

describe("the pace of the requests of the imports", () => {
  it("sends the first request at once, and the next one 25 s after it", async () => {
    const clock = fakeClock();
    const turn = createPace(25_000, clock);

    await turn();
    await turn();

    assert.deepEqual(clock.waits, [25_000]);
  });

  it("lets a request sent after a longer pause leave at once", async () => {
    const clock = fakeClock();
    const turn = createPace(25_000, clock);

    await turn();
    clock.time = 60_000;
    await turn();

    assert.deepEqual(clock.waits, []);
  });

  it("makes the requests of imports running together take turns", async () => {
    const clock = fakeClock();
    const turn = createPace(25_000, clock);

    await Promise.all([turn(), turn(), turn()]);

    assert.deepEqual(clock.waits, [25_000, 50_000]);
  });
});
