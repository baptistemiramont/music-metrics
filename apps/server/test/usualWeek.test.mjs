import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { comparedWeek } = await importBuilt("./test/usualWeek.entry.ts");

const MONDAY = 1;
const SATURDAY = 6;
const SUNDAY = 7;
const at = (weekday, hour, listens) => ({ weekday, hour, listens });
const hourOf = ({ hours }, weekday, hour) =>
  hours.find((h) => h.weekday === weekday && h.hour === hour);

describe("the typical week against the usual week", () => {
  it("holds every hour of every weekday, from Monday at midnight", () => {
    const { hours } = comparedWeek([at(MONDAY, 20, 1)], [at(MONDAY, 20, 1)], 1);

    assert.equal(hours.length, 7 * 24);
    assert.deepEqual(
      [hours[0], hours.at(-1)].map(({ weekday, hour }) => [weekday, hour]),
      [
        [MONDAY, 0],
        [SUNDAY, 23],
      ],
    );
  });

  it("expect of each hour its usual share of the listens of the period", () => {
    const week = comparedWeek(
      [at(MONDAY, 20, 30), at(SATURDAY, 10, 10)],
      [at(MONDAY, 20, 100), at(SATURDAY, 10, 300)],
      1,
    );

    assert.equal(hourOf(week, MONDAY, 20).listens, 30);
    assert.equal(hourOf(week, MONDAY, 20).expected, 10);
    assert.equal(hourOf(week, SATURDAY, 10).expected, 30);
    assert.equal(hourOf(week, MONDAY, 21).expected, 0);
  });

  it("tell how many times the expected listens an hour got, unless chance could make the gap", () => {
    const period = [at(MONDAY, 20, 30), at(SATURDAY, 10, 10)];
    const usual = [at(MONDAY, 20, 100), at(SATURDAY, 10, 100)];
    // 20 listens expected of each, chance makes about 4.5 apart
    const apart = comparedWeek(period, usual, 1);
    assert.equal(hourOf(apart, MONDAY, 20).ratio, 1.5);
    assert.equal(hourOf(apart, SATURDAY, 10).ratio, 0.5);
    // Listens 3 at a time make chance spread them wider, about 7.7
    const together = comparedWeek(period, usual, 3);
    assert.equal(hourOf(together, MONDAY, 20).ratio, null);
    assert.equal(hourOf(together, SATURDAY, 10).ratio, null);
  });

  it("find too few listens to tell under 10 expected", () => {
    const week = comparedWeek(
      [at(MONDAY, 20, 12), at(SATURDAY, 10, 8)],
      [at(MONDAY, 20, 60), at(SATURDAY, 10, 40)],
      1,
    );

    assert.equal(hourOf(week, MONDAY, 20).tooFew, false);
    assert.equal(hourOf(week, SATURDAY, 10).tooFew, true);
  });

  it("tell the block of the week that gained the most and the one that lost the most, in points", () => {
    const { more, fewer } = comparedWeek(
      [at(MONDAY, 20, 60), at(SATURDAY, 10, 30), at(SUNDAY, 1, 10)],
      [at(MONDAY, 20, 400), at(SATURDAY, 10, 500), at(SUNDAY, 1, 100)],
      1,
    );

    assert.deepEqual(more, { weekend: false, part: "evening", points: 20 });
    assert.deepEqual(fewer, { weekend: true, part: "morning", points: -20 });
  });

  it("count an hour past midnight in the night of its own day", () => {
    const { more, fewer } = comparedWeek(
      [at(SATURDAY, 2, 70), at(MONDAY, 23, 30)],
      [at(SATURDAY, 2, 500), at(MONDAY, 23, 500)],
      1,
    );

    assert.deepEqual(more, { weekend: true, part: "night", points: 20 });
    assert.deepEqual(fewer, { weekend: false, part: "night", points: -20 });
  });

  it("tell no block under 3 points, nor one chance could make", () => {
    const usual = [at(MONDAY, 20, 500), at(SATURDAY, 10, 500)];
    const slight = comparedWeek(
      [at(MONDAY, 20, 520), at(SATURDAY, 10, 480)],
      usual,
      1,
    );
    assert.deepEqual([slight.more, slight.fewer], [null, null]);
    // 80% against 50%, but of 5 listens
    const few = comparedWeek(
      [at(MONDAY, 20, 4), at(SATURDAY, 10, 1)],
      usual,
      1,
    );
    assert.deepEqual([few.more, few.fewer], [null, null]);
  });
});
