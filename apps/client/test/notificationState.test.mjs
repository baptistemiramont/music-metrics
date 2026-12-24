import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isAppleMobile,
  notificationStateOf,
} from "../src/services/notificationState.ts";

describe("the notifications of a device", () => {
  const stateWith = (browser) =>
    notificationStateOf({
      canPush: true,
      appleMobile: false,
      installed: false,
      permission: "default",
      subscribed: false,
      ...browser,
    });

  it("are on once allowed and turned on", () => {
    assert.equal(stateWith({}), "off");
    assert.equal(stateWith({ permission: "granted" }), "off");
    assert.equal(stateWith({ permission: "granted", subscribed: true }), "on");
  });

  it("are blocked once refused, even when they were on", () => {
    assert.equal(
      stateWith({ permission: "denied", subscribed: true }),
      "blocked",
    );
  });

  it("wait for the app to be installed on an iPhone", () => {
    assert.equal(stateWith({ appleMobile: true, canPush: false }), "install");
    assert.equal(stateWith({ appleMobile: true, installed: true }), "off");
  });

  it("are unavailable in a browser that cannot receive them, an old iPhone's app included", () => {
    assert.equal(stateWith({ canPush: false }), "unavailable");
    assert.equal(
      stateWith({ canPush: false, appleMobile: true, installed: true }),
      "unavailable",
    );
  });
});

describe("an iPhone or an iPad", () => {
  const MAC =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";

  it("is told from a Mac, which an iPad presents itself as", () => {
    const iPhone =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

    assert.equal(isAppleMobile({ userAgent: iPhone, maxTouchPoints: 5 }), true);
    assert.equal(isAppleMobile({ userAgent: MAC, maxTouchPoints: 5 }), true);
    assert.equal(isAppleMobile({ userAgent: MAC, maxTouchPoints: 0 }), false);
  });
});
