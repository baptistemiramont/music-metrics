import { PartOfDay, WeekBlock } from "../../services/apis/habits";
import { Listened } from "../../services/apis/recap";
import { translated } from "../../services/language";
import { formatNumber, formatPercent, plural } from "../../services/numbers";
import { formatDate } from "../../services/statsDays";
import { Measure } from "../../services/timeline";

// The parts of the day in the plural, as a block of the week names them
const PARTS_EN: Record<PartOfDay, string> = {
  morning: "mornings",
  afternoon: "afternoons",
  evening: "evenings",
  night: "nights",
};
const PARTS_FR: Record<PartOfDay, string> = {
  morning: "matins",
  afternoon: "après-midi",
  evening: "soirs",
  night: "nuits",
};

const en = {
  habits: {
    subtitle: "When you listen, day after day, over the time span on the right",
  },
  days: (start: string, end: string) => `${start} to ${end}`,
  dayNumbers: {
    busiestDay: "Busiest day",
    longestStreak: "Longest streak",
    currentStreak: "Current streak",
    activeDays: "Active days",
    none: "None",
    topSongs: "its top songs",
    nothingPlayed: "Nothing played in this period",
    inARow: "Days in a row with a listen",
    inARowToToday: "Days in a row with a listen, up to today",
    active: (active: number, days: number) =>
      `${formatNumber(active)} of ${plural(days, "day")} with a listen`,
  },
  calendar: {
    title: "Calendar",
    // The weekdays named beside the calendar, from Monday, the others blank
    weekdays: ["Mon", "", "Wed", "", "Fri", "", ""],
    day: (date: string, listened: string | undefined) =>
      `${date}: ${listened ?? "nothing played"}`,
    open: (label: string) => `${label}, see its top songs`,
    less: "Less",
    more: "More",
  },
  week: {
    title: "Typical week",
    info: "Your listening at each hour of each day of the week. Against usual, each hour is compared in listens with your usual week, the one of your whole history, and stands out only when its gap is more than chance would make",
    tabs: { period: "This period", usual: "Against usual" },
    // From Monday
    weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    hour: (weekday: string, hour: string, listened: string, share: string) =>
      `${weekday} ${hour}: ${listened}, ${share} of your listening`,
    nothingAt: (weekday: string, hour: string) =>
      `${weekday} ${hour}: nothing played`,
    // ratio: how many times the usual listens, null without any
    standsOut: (
      weekday: string,
      hour: string,
      listens: string,
      expected: string,
      ratio: string | null,
    ) =>
      `${weekday} ${hour}: ${listens}, usually about ${expected}${ratio === null ? "" : ` (${ratio} times)`}`,
    asUsual: (
      weekday: string,
      hour: string,
      listens: string,
      expected: string,
    ) => `${weekday} ${hour}: ${listens}, as usual (about ${expected})`,
    tooFew: (weekday: string, hour: string, listens: string) =>
      `${weekday} ${hour}: ${listens}, too few to tell`,
    less: "Less than usual",
    same: "As usual",
    more: "More than usual",
    block: (part: PartOfDay, weekend: boolean) =>
      `${weekend ? "weekend" : "weekday"} ${PARTS_EN[part]}`,
    moreAndFewer: (
      more: string,
      morePoints: string,
      fewer: string,
      fewerPoints: string,
    ) =>
      `You listened more on ${more} than usual (${morePoints}), less on ${fewer} (${fewerPoints})`,
    moreOnly: (more: string, points: string) =>
      `You listened more on ${more} than usual (${points})`,
    fewerOnly: (fewer: string, points: string) =>
      `You listened less on ${fewer} than usual (${points})`,
    asUsualTimes: "You listened at your usual times",
    points: (points: number) =>
      `${points > 0 ? "+" : ""}${plural(points, "point")}`,
  },
  parts: {
    title: "Parts of the day",
    info: "Your listens of the morning, from 05:00 to 11:00, of the afternoon to 17:00, of the evening to 22:00 and of the night to 05:00",
    tabs: { artists: "Artists", songs: "Songs" },
    names: {
      morning: "Morning",
      afternoon: "Afternoon",
      evening: "Evening",
      night: "Night",
    },
    hours: (from: string, to: string) => `${from} to ${to}`,
    nothingPlayed: "Nothing played",
  },
  variety: {
    title: "Variety",
    info: "Your listens in each step of the period, and how many different songs and artists they went to. An artist counts as in your tops",
    listens: "Listens",
    songs: "Different songs",
    artists: "Different artists",
  },
  hooks: {
    title: "Hooked songs",
    info: "A song hooks you when you play it about twice a week or more for weeks, 12 times at least. It comes back when it hooks you again after 12 weeks without. The bars show your listens of each week, from 4 weeks before",
    empty: "No song hooked you in this period",
    detail: (comeback: boolean, start: string, weeks: number) =>
      `, ${comeback ? "came back" : "from"} ${start} for ${plural(weeks, "week")}`,
    hooks: "Hooks",
    hooksLegend: (firsts: number, comebacks: number) =>
      `${formatNumber(firsts)} new, ${formatNumber(comebacks)} came back`,
    clickedLate: "Clicked late",
    none: "None",
    clickedLateLegend: "Known 2 months or more before",
    hookedFor: "Hooked for",
    onAverage: "On average",
    stillThere: "Still there",
    tooEarly: "Too early",
    yearLater: "Played again a year after",
    noYearLater: "No year after is over yet",
    perMonth: "Per month",
    perYear: "Per year",
    // The first hooks that did not click late
    firstsNotLate: "New",
    comebacks: "Came back",
  },
};

const fr: typeof en = {
  habits: {
    subtitle:
      "Quand tu écoutes, jour après jour, sur la période choisie à droite",
  },
  days: (start, end) => `Du ${start} au ${end}`,
  dayNumbers: {
    busiestDay: "Journée record",
    longestStreak: "Plus longue série",
    currentStreak: "Série en cours",
    activeDays: "Jours actifs",
    none: "Aucun",
    topSongs: "ses titres les plus écoutés",
    nothingPlayed: "Rien écouté sur cette période",
    inARow: "Jours d'affilée avec au moins une écoute",
    inARowToToday:
      "Jours d'affilée avec au moins une écoute, jusqu'à aujourd'hui",
    active: (active, days) =>
      `${plural(active, "jour")} sur ${formatNumber(days)} avec au moins une écoute`,
  },
  calendar: {
    title: "Calendrier",
    weekdays: ["lun.", "", "mer.", "", "ven.", "", ""],
    day: (date, listened) => `${date} : ${listened ?? "rien écouté"}`,
    open: (label) => `${label}, voir ses titres les plus écoutés`,
    less: "Moins",
    more: "Plus",
  },
  week: {
    title: "Semaine type",
    info: "Ton écoute à chaque heure de chaque jour de la semaine. Comparée à l'habitude, chaque heure se mesure en écoutes à ta semaine habituelle, celle de tout ton historique, et ne ressort que si son écart dépasse ce que ferait le hasard",
    tabs: { period: "Cette période", usual: "Comparée à l'habitude" },
    weekdays: ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."],
    hour: (weekday, hour, listened, share) =>
      `${weekday} ${hour} : ${listened}, ${share} de ton écoute`,
    nothingAt: (weekday, hour) => `${weekday} ${hour} : rien écouté`,
    standsOut: (weekday, hour, listens, expected, ratio) =>
      `${weekday} ${hour} : ${listens}, environ ${expected} d'habitude${ratio === null ? "" : ` (${ratio} fois)`}`,
    asUsual: (weekday, hour, listens, expected) =>
      `${weekday} ${hour} : ${listens}, comme d'habitude (environ ${expected})`,
    tooFew: (weekday, hour, listens) =>
      `${weekday} ${hour} : ${listens}, trop peu pour le dire`,
    less: "Moins que d'habitude",
    same: "Comme d'habitude",
    more: "Plus que d'habitude",
    block: (part, weekend) =>
      `les ${PARTS_FR[part]} ${weekend ? "du week-end" : "de semaine"}`,
    moreAndFewer: (more, morePoints, fewer, fewerPoints) =>
      `Tu as plus écouté ${more} que d'habitude (${morePoints}), moins ${fewer} (${fewerPoints})`,
    moreOnly: (more, points) =>
      `Tu as plus écouté ${more} que d'habitude (${points})`,
    fewerOnly: (fewer, points) =>
      `Tu as moins écouté ${fewer} que d'habitude (${points})`,
    asUsualTimes: "Tu as écouté à tes heures habituelles",
    points: (points) => `${points > 0 ? "+" : ""}${plural(points, "point")}`,
  },
  parts: {
    title: "Moments de la journée",
    info: "Tes écoutes du matin, de 05:00 à 11:00, de l'après-midi jusqu'à 17:00, du soir jusqu'à 22:00 et de la nuit jusqu'à 05:00",
    tabs: { artists: "Artistes", songs: "Titres" },
    names: {
      morning: "Matin",
      afternoon: "Après-midi",
      evening: "Soir",
      night: "Nuit",
    },
    hours: (from, to) => `De ${from} à ${to}`,
    nothingPlayed: "Rien écouté",
  },
  variety: {
    title: "Variété",
    info: "Tes écoutes à chaque pas de la période, et combien de titres et d'artistes différents elles ont touchés. Un artiste compte comme dans tes tops",
    listens: "Écoutes",
    songs: "Titres différents",
    artists: "Artistes différents",
  },
  hooks: {
    title: "Titres qui t'ont accroché",
    info: "Un titre t'accroche quand tu l'écoutes à peu près deux fois par semaine ou plus, des semaines durant, et au moins 12 fois. Il revient quand il t'accroche de nouveau après 12 semaines sans l'écouter. Les barres montrent tes écoutes de chaque semaine, à partir de 4 semaines avant",
    empty: "Aucun titre ne t'a accroché sur cette période",
    detail: (comeback, start, weeks) =>
      `, ${comeback ? "revenu" : "accroché"} le ${start} pendant ${plural(weeks, "semaine")}`,
    hooks: "Accroches",
    hooksLegend: (firsts, comebacks) =>
      `${plural(firsts, "nouvelle")}, ${plural(comebacks, "revenue")}`,
    clickedLate: "Déclic tardif",
    none: "Aucun",
    clickedLateLegend: "Titres connus 2 mois ou plus avant",
    hookedFor: "Durée d'accroche",
    onAverage: "En moyenne",
    stillThere: "Toujours là",
    tooEarly: "Trop tôt",
    yearLater: "Réécoutés un an après",
    noYearLater: "Pas encore un an de recul",
    perMonth: "Par mois",
    perYear: "Par année",
    firstsNotLate: "Nouvelles",
    comebacks: "Revenues",
  },
};

export const texts = translated(en, fr);

// "5 March 2026 to 9 March 2026", or the day alone
export const formatDays = (start: string, end: string) =>
  start === end
    ? formatDate(start)
    : texts().days(formatDate(start), formatDate(end));

// The listens or the time of a day or an item, as the account measures them
export const measuredOf = (
  measure: Measure,
  { listens, durationMs }: Listened,
) => (measure === "number" ? listens : durationMs);

// "14%", 0% of nothing
export const formatShare = (part: number, whole: number) =>
  formatPercent(whole > 0 ? Math.round((100 * part) / whole) : 0);

// "You listened more on weekday evenings than usual (+12 points), less on
// weekend mornings (-7 points)", what stands out of the usual week
export const weekSummary = (
  more: WeekBlock | null,
  fewer: WeekBlock | null,
) => {
  const t = texts().week;
  const name = ({ weekend, part }: WeekBlock) => t.block(part, weekend);
  if (more && fewer) {
    return t.moreAndFewer(
      name(more),
      t.points(more.points),
      name(fewer),
      t.points(fewer.points),
    );
  }
  if (more) {
    return t.moreOnly(name(more), t.points(more.points));
  }
  if (fewer) {
    return t.fewerOnly(name(fewer), t.points(fewer.points));
  }
  return t.asUsualTimes;
};
