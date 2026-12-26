import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  closeFailedCalls,
  hasUntoldFailure,
  loadOrNote,
  noteFailedCall,
  retryFailedCalls,
} from "../src/services/failedCalls.ts";

describe("the calls that failed", () => {
  const forgets = [];
  // A call that failed, which counts the times it is asked again
  const fail = (told) => {
    const call = { asked: 0 };
    call.forget = noteFailedCall(() => {
      call.asked += 1;
      call.forget();
    }, told);
    forgets.push(call.forget);
    return call;
  };

  afterEach(() => forgets.splice(0).forEach((forget) => forget()));

  it("are told until each one is asked again or no longer needed", () => {
    assert.equal(hasUntoldFailure(), false);

    const [first, second] = [fail(), fail()];
    first.forget();
    assert.equal(hasUntoldFailure(), true);

    second.forget();
    assert.equal(hasUntoldFailure(), false);
  });

  it("are all asked again, once", () => {
    const calls = [fail(), fail(), fail(true)];

    retryFailedCalls();
    retryFailedCalls();

    assert.deepEqual(
      calls.map(({ asked }) => asked),
      [1, 1, 1],
    );
    assert.equal(hasUntoldFailure(), false);
  });

  it("are not asked again in a loop when they fail again at once", () => {
    let asked = 0;
    const failAgain = () => {
      const forget = noteFailedCall(() => {
        asked += 1;
        forget();
        failAgain();
      });
      forgets.push(forget);
    };
    failAgain();

    retryFailedCalls();

    assert.equal(asked, 1);
    assert.equal(hasUntoldFailure(), true);
  });

  it("are left to the page that tells them itself", () => {
    fail(true);

    assert.equal(hasUntoldFailure(), false);
  });

  it("are told no more once closed, but still asked again", () => {
    const closed = fail();
    closeFailedCalls();
    assert.equal(hasUntoldFailure(), false);

    fail();
    assert.equal(hasUntoldFailure(), true);

    retryFailedCalls();
    assert.equal(closed.asked, 1);
  });

  describe("while loading what the page needs", () => {
    const settled = () => new Promise(setImmediate);
    // A load that fails as many times as told, then succeeds
    const failing = (times) => {
      const load = async () => {
        load.asked += 1;
        if (load.asked <= times) throw new Error("down");
      };
      load.asked = 0;
      return load;
    };

    beforeEach((t) => t.mock.method(console, "error", () => {}));

    it("are noted at each failure, until one succeeds", async () => {
      const load = failing(2);
      loadOrNote(load);
      await settled();
      assert.equal(hasUntoldFailure(), true);

      retryFailedCalls();
      await settled();
      assert.equal(hasUntoldFailure(), true);

      retryFailedCalls();
      await settled();
      assert.equal(hasUntoldFailure(), false);

      retryFailedCalls();
      assert.equal(load.asked, 3);
    });

    it("are left to the page when it tells this error itself", async () => {
      const [missing, down] = [new Error("missing"), new Error("down")];
      const isTold = (error) => error === missing;

      forgets.push(loadOrNote(() => Promise.reject(missing), isTold));
      await settled();
      assert.equal(hasUntoldFailure(), false);

      forgets.push(loadOrNote(() => Promise.reject(down), isTold));
      await settled();
      assert.equal(hasUntoldFailure(), true);
    });

    it("are forgotten once the page no longer needs them", async () => {
      const load = failing(9);
      const stop = loadOrNote(load);
      await settled();
      stop();
      assert.equal(hasUntoldFailure(), false);

      // Left before the failure comes
      loadOrNote(load)();
      await settled();
      assert.equal(hasUntoldFailure(), false);
    });
  });
});
