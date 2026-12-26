// The typical week of a period against the usual week, the typical week of
// the whole history: what stands out of it, in listens.

import { PartOfDay } from "@music-metrics/contract";

import { PARTS_OF_DAY, partOfHour } from "./partsOfDay";

// An hour of a weekday, from 1 on Monday to 7 on Sunday as $isoDayOfWeek
// counts them, and its listens
export interface WeekHour {
  weekday: number;
  hour: number;
  listens: number;
}

// An hour of the typical week of a period against the usual week
export interface ComparedHour extends WeekHour {
  // Its share of the usual week, in listens of the period
  expected: number;
  // Its listens over the expected ones, null when chance could make the gap
  ratio: number | null;
  // Too few listens expected to tell it from the usual
  tooFew: boolean;
}

// The weekdays or the weekend at a part of the day, and the points of the
// listening it gained on the usual week, negative when it lost some
export interface WeekBlock {
  weekend: boolean;
  part: PartOfDay;
  points: number;
}

// A gap stands out from CHANCE times the gap chance makes. Listens come in
// sessions, so that gap is the square root of the expected listens times the
// clump: the listens of a listened hour, weighted by its listens, 1 if each
// listen came alone.
const CHANCE = 2;
// Under FEW expected listens, an hour as usual is too few to tell
const FEW = 10;
// The points a block gains or loses at least to stand out
const NOTABLE = 3;

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const isWeekend = (weekday: number) => weekday >= 6;

const listensOf = (
  hours: WeekHour[],
  keep: (hour: WeekHour) => boolean = () => true,
) => hours.filter(keep).reduce((sum, { listens }) => sum + listens, 0);

const standsOut = (listens: number, expected: number, clump: number) =>
  Math.abs(listens - expected) >= CHANCE * Math.sqrt(expected * clump);

// The typical week of a period against the usual week, both of listens: each
// hour of each weekday, and the blocks that gained and lost the most among
// those that stand out by NOTABLE points or more. clump: as CHANCE reads it.
export const comparedWeek = (
  period: WeekHour[],
  usual: WeekHour[],
  clump: number,
) => {
  const total = listensOf(period);
  const usualTotal = listensOf(usual);
  const hours: ComparedHour[] = WEEKDAYS.flatMap((weekday) =>
    HOURS.map((hour) => {
      const at = (h: WeekHour) => h.weekday === weekday && h.hour === hour;
      const listens = listensOf(period, at);
      const expected = (listensOf(usual, at) / usualTotal) * total;
      return {
        weekday,
        hour,
        listens,
        expected,
        ratio:
          expected > 0 && standsOut(listens, expected, clump)
            ? listens / expected
            : null,
        tooFew: expected < FEW,
      };
    }),
  );

  const blocks = [false, true].flatMap((weekend) =>
    PARTS_OF_DAY.flatMap(({ part }): WeekBlock[] => {
      const inBlock = (h: WeekHour) =>
        isWeekend(h.weekday) === weekend && partOfHour(h.hour) === part;
      const listens = listensOf(period, inBlock);
      const usualShare = listensOf(usual, inBlock) / usualTotal;
      const gain = 100 * (listens / total - usualShare);
      return Math.abs(gain) >= NOTABLE &&
        standsOut(listens, usualShare * total, clump)
        ? [{ weekend, part, points: Math.round(gain) }]
        : [];
    }),
  );
  const most = (sign: 1 | -1) =>
    blocks
      .filter(({ points }) => sign * points > 0)
      .reduce<WeekBlock | null>(
        (best, block) =>
          best === null || sign * block.points > sign * best.points
            ? block
            : best,
        null,
      );
  return { hours, more: most(1), fewer: most(-1) };
};
