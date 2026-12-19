import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  historyPath,
  listenedYears,
  monthOfAddress,
} from "../src/services/itemHistory.ts";

const month = (year, m, plays) => ({
  _id: { year, month: m },
  plays,
  durationMs: plays * 180_000,
});

describe("the history of an artist, an album or a song", () => {
  it("reads the month its address names", () => {
    assert.equal(
      monthOfAddress(new URLSearchParams("month=2025-03&sort=duration")),
      "2025-03",
    );
  });

  it("reads no month from an address without one, or with one that is not", () => {
    for (const query of ["", "month=2025-13", "month=2025-3", "month=march"]) {
      assert.equal(monthOfAddress(new URLSearchParams(query)), undefined);
    }
  });

  it("lists the months listened by year, the latest first", () => {
    const months = [
      month(2024, 11, 4),
      month(2024, 12, 1),
      month(2025, 2, 7),
      month(2025, 3, 2),
    ];

    assert.deepEqual(listenedYears(months), [
      {
        year: 2025,
        months: [
          { month: "2025-03", plays: 2 },
          { month: "2025-02", plays: 7 },
        ],
      },
      {
        year: 2024,
        months: [
          { month: "2024-12", plays: 1 },
          { month: "2024-11", plays: 4 },
        ],
      },
    ]);
  });

  it("gives the address of the listens of a song, of one month when asked", () => {
    assert.equal(historyPath("song", "hit"), "/song/hit/history");
    assert.equal(
      historyPath("album", "first", "2025-03"),
      "/album/first/history?month=2025-03",
    );
  });
});
