import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingPeriod } from "../src/services/keptPeriod.ts";

const words = (query) => Object.fromEntries(query.entries());

describe("the period a page opens on", () => {
  it("is the one the tab kept, when its link has none", () => {
    const link = new URLSearchParams("sort=count");

    assert.deepEqual(words(openingPeriod(link, "gname=This+year")), {
      gname: "This year",
    });
  });

  it("is the one of its link, rather than the one the tab kept", () => {
    const link = new URLSearchParams("gname=This+month");

    assert.deepEqual(words(openingPeriod(link, "gname=This+year")), {
      gname: "This month",
    });
  });

  it("is the one of its link, chosen by hand", () => {
    const link = new URLSearchParams(
      "gtype=custom&gstart=2026-01-01&gend=2026-02-01",
    );

    assert.deepEqual(words(openingPeriod(link, "gname=This+year")), {
      gtype: "custom",
      gstart: "2026-01-01",
      gend: "2026-02-01",
    });
  });

  it("is the link alone, when neither the link nor the tab has one", () => {
    const link = new URLSearchParams("sort=count");

    assert.deepEqual(words(openingPeriod(link, undefined)), { sort: "count" });
  });
});
