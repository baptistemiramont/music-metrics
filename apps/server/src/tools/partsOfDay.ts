// The parts of the day, from and to an hour of the time zone of the
// statistics, the night across midnight
export const PARTS_OF_DAY = [
  { part: "morning", from: 5, to: 11 },
  { part: "afternoon", from: 11, to: 17 },
  { part: "evening", from: 17, to: 22 },
  { part: "night", from: 22, to: 5 },
] as const;

export type PartOfDay = (typeof PARTS_OF_DAY)[number]["part"];

// The part of the day of an hour, from 0 to 23
export const partOfHour = (hour: number): PartOfDay =>
  PARTS_OF_DAY.find(({ from, to }) => from <= hour && hour < to)?.part ??
  "night";
