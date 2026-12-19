import {
  ArtistWeeks,
  DeepDive,
  Era,
  Stretch,
} from "../../../services/apis/artists";
import { Hook } from "../../../services/apis/tracks";
import { DateFormatter } from "../../../services/date";
import { translated } from "../../../services/language";
import { formatNumber, formatPercent, plural } from "../../../services/numbers";
import { isOngoing, Measure } from "../../../services/timeline";

// "de" before a month, "d'" before one starting with a vowel: "d'avr. 2025"
const fromMonth = (month: string) =>
  /^[aeiou]/i.test(month) ? `d'${month}` : `de ${month}`;

const en = {
  since: (month: string) => `since ${month}`,
  fromTo: (from: string, to: string) => `from ${from} to ${to}`,
  firstEra: (dates: string) => `Your era ${dates}`,
  eraAgain: (dates: string) => `again ${dates}`,
  diveNames: {
    first: "Deep dive",
    comeback: "Dove in again",
    again: "Played a lot again",
  } satisfies Record<DeepDive["kind"], string>,
  firstDive: (month: string, weeks: number, ongoing: boolean) =>
    `Deep dive in ${month} for ${plural(weeks, "week")}${ongoing ? " so far" : ""}`,
  divesAgain: (count: number) =>
    `dove in again ${count === 1 ? "once" : `${formatNumber(count)} times`}`,
  playedAgain: (count: number) =>
    `played a lot again ${count === 1 ? "once more" : `${formatNumber(count)} more times`}`,
  eraStart: (artistName: string) => `the start of your ${artistName} era`,
  noDive: "No deep dive yet",
  hookNames: {
    first: "Hooked",
    comeback: "Came back",
    again: "Played a lot again",
  } satisfies Record<Hook["kind"], string>,
  firstHook: (month: string, weeks: number, ongoing: boolean) =>
    `Hooked in ${month} for ${plural(weeks, "week")}${ongoing ? " so far" : ""}`,
  cameBack: (count: number) =>
    `came back ${count === 1 ? "once" : `${formatNumber(count)} times`}`,
  noHook: "No hook yet",
  overTime: {
    title: "Over time",
    tabs: {
      months: "Months",
      weeks: "Weeks",
      weekdays: "Weekdays",
      hours: "Hours",
    },
  },
  months: {
    value: (value: number, measure: Measure) =>
      `${formatNumber(value)} ${measure === "number" ? "plays" : "min"}`,
    // band: the era or the hook the month is in, if any
    detail: (share: number, band?: string) =>
      `${formatPercent(share)} of all your listening${band ? `, ${band}` : ""}`,
    inEra: "your era",
    inHook: "hooked",
  },
  weeks: {
    label: (day: string) => `Week of ${day}`,
    value: (plays: number) => `${formatNumber(plays)} plays`,
  },
  shares: {
    items: { artist: "This artist", song: "This song", album: "This album" },
    all: "All your listening",
    detail: (usual: string) => `against ${usual} of all your listening`,
  },
};

const fr: typeof en = {
  since: (month) => `depuis ${month}`,
  fromTo: (from, to) => `${fromMonth(from)} à ${to}`,
  firstEra: (dates) => `Ton époque ${dates}`,
  eraAgain: (dates) => `de nouveau ${dates}`,
  diveNames: {
    first: "Plongée",
    comeback: "Replongé",
    again: "Beaucoup réécouté",
  },
  firstDive: (month, weeks, ongoing) =>
    ongoing
      ? `Plongée en ${month}, ${plural(weeks, "semaine")} pour l'instant`
      : `Plongée en ${month} pendant ${plural(weeks, "semaine")}`,
  divesAgain: (count) =>
    `replongé ${count === 1 ? "une fois" : `${formatNumber(count)} fois`}`,
  playedAgain: (count) =>
    `beaucoup réécouté ${count === 1 ? "une fois de plus" : `${formatNumber(count)} fois de plus`}`,
  eraStart: (artistName) => `le début de ton époque ${artistName}`,
  noDive: "Pas encore de plongée",
  hookNames: {
    first: "Accroché",
    comeback: "Revenu",
    again: "Beaucoup réécouté",
  },
  firstHook: (month, weeks, ongoing) =>
    ongoing
      ? `Accroché en ${month}, ${plural(weeks, "semaine")} pour l'instant`
      : `Accroché en ${month} pendant ${plural(weeks, "semaine")}`,
  cameBack: (count) =>
    `revenu ${count === 1 ? "une fois" : `${formatNumber(count)} fois`}`,
  noHook: "Pas encore d'accroche",
  overTime: {
    title: "Au fil du temps",
    tabs: {
      months: "Mois",
      weeks: "Semaines",
      weekdays: "Jours",
      hours: "Heures",
    },
  },
  months: {
    value: (value, measure) =>
      measure === "number"
        ? plural(value, "écoute")
        : `${formatNumber(value)} min`,
    detail: (share, band) =>
      `${formatPercent(share)} de toute ton écoute${band ? `, ${band}` : ""}`,
    inEra: "ton époque",
    inHook: "accroché",
  },
  weeks: {
    label: (day) => `Semaine du ${day}`,
    value: (plays) => plural(plays, "écoute"),
  },
  shares: {
    items: { artist: "Cet artiste", song: "Ce titre", album: "Cet album" },
    all: "Toute ton écoute",
    detail: (usual) => `contre ${usual} de toute ton écoute`,
  },
};

export const texts = translated(en, fr);

// "YYYY-MM" or "YYYY-MM-DD" as "Dec 2025"
export const shortMonth = (day: string) => {
  const [year, month] = day.split("-").map(Number);
  return DateFormatter.toShortMonthStringYear(new Date(year!, month! - 1, 1));
};

// "since Aug 2026" for an era going on, "from Dec 2025 to Apr 2026" for
// another
export const eraDates = (era: Pick<Era, "from" | "to">, today: string) =>
  isOngoing(era, today)
    ? texts().since(shortMonth(era.from))
    : texts().fromTo(shortMonth(era.from), shortMonth(era.to));

// "Your era from Dec 2025 to Apr 2026, again since Aug 2026"
export const erasText = (eras: Era[], today: string) => {
  const t = texts();
  return eras
    .map((era, i) => (i === 0 ? t.firstEra : t.eraAgain)(eraDates(era, today)))
    .join(", ");
};

// The first stretch, said with its month and its weeks, then how many came
// back after a long break and how many were played a lot again sooner, null
// without any. note: said right after the first one.
const stretchesText = (
  stretches: Stretch[],
  says: {
    first: (month: string, weeks: number, ongoing: boolean) => string;
    comebacks: (count: number) => string;
  },
  note?: string,
) => {
  const [first] = stretches;
  if (!first) {
    return null;
  }
  const count = (kind: Stretch["kind"]) =>
    stretches.filter((stretch) => stretch.kind === kind).length;
  const comebacks = count("comeback");
  const again = count("again");
  return [
    says.first(shortMonth(first.start), first.weeks, first.ongoing),
    note,
    comebacks > 0 && says.comebacks(comebacks),
    again > 0 && texts().playedAgain(again),
  ]
    .filter(Boolean)
    .join(", ");
};

// "Deep dive in Mar 2022 for 9 weeks, the start of your Lorde era, dove in
// again once, played a lot again 2 more times", null without a deep dive.
// note: said right after the first one.
export const divesText = (weeks: ArtistWeeks, note?: string) => {
  const t = texts();
  return stretchesText(
    weeks.dives,
    { first: t.firstDive, comebacks: t.divesAgain },
    note,
  );
};

// "Hooked in Mar 2022 for 6 weeks, came back once, played a lot again 2 more
// times", null without a hook
export const hooksText = (hooks: Hook[]) => {
  const t = texts();
  return stretchesText(hooks, { first: t.firstHook, comebacks: t.cameBack });
};
