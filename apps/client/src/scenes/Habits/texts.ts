import { Listened } from "../../services/apis/recap";
import { translated } from "../../services/language";
import { formatNumber, formatPercent, plural } from "../../services/numbers";
import { formatDate } from "../../services/statsDays";
import { Measure } from "../../services/timeline";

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
    // The weekdays named beside the calendar, from Sunday
    weekdays: ["", "Mon", "", "Wed", "", "Fri", ""],
    day: (date: string, listened: string | undefined) =>
      `${date}: ${listened ?? "nothing played"}`,
    open: (label: string) => `${label}, see its top songs`,
    less: "Less",
    more: "More",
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
    weekdays: ["", "lun.", "", "mer.", "", "ven.", ""],
    day: (date, listened) => `${date} : ${listened ?? "rien écouté"}`,
    open: (label) => `${label}, voir ses titres les plus écoutés`,
    less: "Moins",
    more: "Plus",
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
