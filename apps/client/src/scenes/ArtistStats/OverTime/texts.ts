import { ArtistWeeks, DeepDive, Era } from "../../../services/apis/artists";
import { DateFormatter } from "../../../services/date";
import { isOngoing } from "../../../services/timeline";

// "YYYY-MM" or "YYYY-MM-DD" as "Dec 2025"
export const shortMonth = (day: string) => {
  const [year, month] = day.split("-").map(Number);
  return DateFormatter.toShortMonthStringYear(new Date(year!, month! - 1, 1));
};

const times = (n: number, once: string, more = "") =>
  n === 1 ? once : `${n} ${more}times`;

// "since Aug 2026" for an era going on, "from Dec 2025 to Apr 2026" for
// another
export const eraDates = (era: Pick<Era, "from" | "to">, today: string) =>
  isOngoing(era, today)
    ? `since ${shortMonth(era.from)}`
    : `from ${shortMonth(era.from)} to ${shortMonth(era.to)}`;

// "Your era from Dec 2025 to Apr 2026, again since Aug 2026"
export const erasText = (eras: Era[], today: string) =>
  eras
    .map(
      (era, i) => `${i === 0 ? "Your era" : "again"} ${eraDates(era, today)}`,
    )
    .join(", ");

export const DIVE_NAMES: Record<DeepDive["kind"], string> = {
  first: "Deep dive",
  comeback: "Dove in again",
  again: "Played a lot again",
};

const diveWeeks = (dive: DeepDive) =>
  `${dive.weeks} week${dive.weeks === 1 ? "" : "s"}${dive.ongoing ? " so far" : ""}`;

// "Deep dive in Mar 2022 for 9 weeks, the start of your Lorde era, dove in
// again once, played a lot again 2 more times", null without a deep dive.
// note: said right after the first one.
export const divesText = (weeks: ArtistWeeks, note?: string) => {
  const [first] = weeks.dives;
  if (!first) {
    return null;
  }
  const count = (kind: DeepDive["kind"]) =>
    weeks.dives.filter((dive) => dive.kind === kind).length;
  const comebacks = count("comeback");
  const again = count("again");
  return [
    `Deep dive in ${shortMonth(first.start)} for ${diveWeeks(first)}`,
    note,
    comebacks > 0 && `dove in again ${times(comebacks, "once")}`,
    again > 0 && `played a lot again ${times(again, "once more", "more ")}`,
  ]
    .filter(Boolean)
    .join(", ");
};
