// The first day of the weeks of the statistics, as the account shown chose
// it: Monday unless it chose Sunday. No import here: the tests load this file
// as it is.

export const FIRST_DAYS_OF_WEEK = ["monday", "sunday"] as const;
export type FirstDayOfWeek = (typeof FIRST_DAYS_OF_WEEK)[number];

// The first day as a weekday number, 0 for Sunday, as date-fns counts them
export type WeekStartsOn = 0 | 1;

const weekStartsOnOf = (day: FirstDayOfWeek | undefined): WeekStartsOn =>
  day === "sunday" ? 0 : 1;

let current: WeekStartsOn = 1;

// Read where no component is, like the period "this week"
export const weekStartsOn = () => current;

export const applyFirstDayOfWeek = (day: FirstDayOfWeek | undefined) => {
  current = weekStartsOnOf(day);
};

// The first day of the week of day number n, counted from 1970-01-01, a
// Thursday
export const weekStartOf = (n: number, startsOn: WeekStartsOn) =>
  n - ((((n + 4 - startsOn) % 7) + 7) % 7);

// The ISO weekdays, 1 for Monday to 7 for Sunday, in the order of the week
export const weekdaysFrom = (startsOn: WeekStartsOn) =>
  startsOn === 0 ? [7, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7];
