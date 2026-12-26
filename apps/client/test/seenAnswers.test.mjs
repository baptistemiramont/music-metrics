import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  answerTo,
  forgetSeenAnswers,
  freshAnswer,
  requestOf,
  seenAnswer,
} from "../src/services/seenAnswers.ts";

const MINUTE = 60_000;

// A call of the API that counts the times it is asked, and answers once told
// to
function newCall() {
  const pending = [];
  const call = () =>
    new Promise((resolve, reject) => pending.push({ resolve, reject }));
  return {
    call,
    asked: () => pending.length,
    answer: (data, index = pending.length - 1) =>
      pending[index].resolve({ data }),
    fail: (error) => pending.at(-1).reject(error),
  };
}

describe("the answers seen during the visit", () => {
  beforeEach(forgetSeenAnswers);

  // Asks and has it answered
  async function seen(api, request, data) {
    const answered = answerTo(request, api.call);
    api.answer(data);
    return answered;
  }

  it("are shown again to the same call with the same arguments, a date by its time and a list by its items", async () => {
    const api = newCall();
    const request = (day, split = "all", ids = ["me", "you"]) =>
      requestOf(api.call, [new Date(day), split, [...ids]]);
    await seen(api, request("2026-01-01"), { count: 3 });

    assert.deepEqual(seenAnswer(request("2026-01-01"))?.data, { count: 3 });
    assert.equal(seenAnswer(request("2026-01-02")), null);
    assert.equal(seenAnswer(request("2026-01-01", "day")), null);
    assert.equal(seenAnswer(request("2026-01-01", "all", ["me"])), null);
    assert.equal(seenAnswer(requestOf(newCall().call, ["2026-01-01"])), null);
  });

  it("are asked for once by the calls made together", async () => {
    const api = newCall();
    const request = () => requestOf(api.call, ["songs"]);

    const both = [answerTo(request(), api.call), answerTo(request(), api.call)];
    api.answer(5);

    assert.deepEqual(await Promise.all(both), [5, 5]);
    assert.equal(api.asked(), 1);
  });

  it("are asked for again once 5 minutes old, and shown until then", async (t) => {
    t.mock.timers.enable({ apis: ["Date"] });
    const api = newCall();
    const request = requestOf(api.call, []);
    await seen(api, request, 5);

    t.mock.timers.tick(5 * MINUTE - 1);
    assert.equal(freshAnswer(request)?.data, 5);
    assert.equal(await answerTo(request, api.call), 5);
    assert.equal(api.asked(), 1);

    t.mock.timers.tick(1);
    assert.equal(freshAnswer(request), null);
    const updated = answerTo(request, api.call);
    assert.equal(api.asked(), 2);
    assert.equal(seenAnswer(request)?.data, 5);
    api.answer(6);
    assert.equal(await updated, 6);
    assert.equal(seenAnswer(request)?.data, 6);
  });

  it("stay the same object when nothing changed, for a chart not to draw again", async (t) => {
    t.mock.timers.enable({ apis: ["Date"] });
    const api = newCall();
    const request = requestOf(api.call, []);
    const first = await seen(api, request, [{ count: 5 }]);
    t.mock.timers.tick(5 * MINUTE);

    assert.equal(await seen(api, request, [{ count: 5 }]), first);
    // Fresh again
    await answerTo(request, api.call);
    assert.equal(api.asked(), 2);
  });

  it("are not remembered when the call fails, and leave the one seen before", async (t) => {
    t.mock.timers.enable({ apis: ["Date"] });
    const api = newCall();
    const request = requestOf(api.call, []);
    await seen(api, request, 5);
    t.mock.timers.tick(5 * MINUTE);

    const failed = answerTo(request, api.call);
    api.fail(new Error("unreachable"));

    await assert.rejects(failed, /unreachable/);
    assert.equal(seenAnswer(request)?.data, 5);
    assert.equal(await seen(api, request, 6), 6);
  });

  it("are forgotten at once, the ones on their way included", async () => {
    const api = newCall();
    const [before, onItsWay] = [["seen"], ["asked"]].map((args) =>
      requestOf(api.call, args),
    );
    await seen(api, before, 1);
    const late = answerTo(onItsWay, api.call);

    forgetSeenAnswers();
    const again = answerTo(onItsWay, api.call);
    assert.equal(seenAnswer(before), null);
    assert.equal(api.asked(), 3);

    // Counted before what made the page forget, and answered after
    api.answer("former", 1);
    assert.equal(await late, "former");
    assert.equal(seenAnswer(onItsWay), null);
    api.answer("new");
    assert.equal(await again, "new");
    assert.equal(seenAnswer(onItsWay)?.data, "new");
  });

  it("are not remembered when they came from the ones kept for offline", async () => {
    const api = newCall();
    const request = requestOf(api.call, []);

    const offline = answerTo(request, api.call, () => false);
    api.answer(5);

    assert.equal(await offline, 5);
    assert.equal(seenAnswer(request), null);
  });

  it("are the last 100 seen, one shown again counting as seen last", async () => {
    const api = newCall();
    const request = (id) => requestOf(api.call, [id]);
    for (let id = 0; id < 100; id += 1) {
      await seen(api, request(id), id);
    }
    await answerTo(request(0), api.call);

    await seen(api, request(100), 100);

    assert.equal(seenAnswer(request(0))?.data, 0);
    assert.equal(seenAnswer(request(1)), null);
    assert.equal(seenAnswer(request(2))?.data, 2);
  });
});
