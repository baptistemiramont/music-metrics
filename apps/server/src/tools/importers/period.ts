import { ImportPeriod } from "./types";

const MINUTE_MS = 60 * 1000;

// The account data names the minute a listen ended, in UTC: "2026-12-06 18:48".
export function periodOfAccountData(endTimes: string[]): ImportPeriod | null {
  const [firstTime] = endTimes;
  if (firstTime === undefined) {
    return null;
  }
  let first = firstTime;
  let last = firstTime;
  for (const endTime of endTimes) {
    if (endTime < first) {
      first = endTime;
    }
    if (endTime > last) {
      last = endTime;
    }
  }
  return {
    start: new Date(`${first}Z`),
    end: new Date(new Date(`${last}Z`).getTime() + MINUTE_MS),
  };
}

export function isWithinPeriods(periods: ImportPeriod[], date: Date) {
  return periods.some(({ start, end }) => start <= date && date < end);
}
