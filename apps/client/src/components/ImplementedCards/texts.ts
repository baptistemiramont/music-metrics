import { translated } from "../../services/language.ts";
import { formatPercent } from "../../services/numbers.ts";

// What a total is compared with, by the unit of its period: its Previous
// period, or the Recap year before
const ENGLISH_BEFORE: Record<string, string> = {
  day: "this time yesterday",
  week: "this time last week",
  month: "this time last month",
  year: "this time last year",
  recap: "last recap",
};
const englishBefore = (unit: string) =>
  ENGLISH_BEFORE[unit] ?? "the previous period";

const ENGLISH_VERSUS: Record<string, string> = {
  day: "yesterday",
  week: "last week",
  month: "last month",
  year: "last year",
  recap: "last recap",
};
const englishVersus = (unit: string) =>
  `vs ${ENGLISH_VERSUS[unit] ?? "previous period"}`;

const en = {
  // The titles of the key numbers read after their number
  artistsListened: { title: (_count: number) => "different artists" },
  bestArtist: {
    title: "Best artist",
    imageAlt: "Your best artist",
    listens: "Songs listened",
    shortListens: "Listens",
    minutes: "Minutes listened",
    shortMinutes: "Minutes",
    songs: "Different songs",
    shortSongs: "Songs",
  },
  bestSong: {
    title: "Best song",
    imageAlt: "Your best song",
    listens: "Times listened",
    shortListens: "Listens",
    minutes: "Minutes listened",
    shortMinutes: "Minutes",
  },
  differentSongs: { title: (_count: number) => "different songs" },
  // unit: the period compared, as the interval names it ("day", "week",
  // "month", "year", "period"), or "recap". The short texts show on the card,
  // the sentences in its tooltip.
  keyNumber: {
    short: {
      same: (unit: string) => `Steady ${englishVersus(unit)}`,
      aboutSame: (unit: string) => `Nearly steady ${englishVersus(unit)}`,
      more: (percent: number, unit: string) =>
        `${formatPercent(percent)} ${englishVersus(unit)}`,
      less: (percent: number, unit: string) =>
        `${formatPercent(percent)} ${englishVersus(unit)}`,
    },
    same: (unit: string) => `Same as ${englishBefore(unit)}`,
    aboutSame: (unit: string) => `About the same as ${englishBefore(unit)}`,
    more: (percent: number, unit: string) =>
      `${formatPercent(percent)} more than ${englishBefore(unit)}`,
    less: (percent: number, unit: string) =>
      `${formatPercent(percent)} less than ${englishBefore(unit)}`,
  },
  songsListened: {
    title: (count: number): string =>
      count === 1 ? "song listened" : "songs listened",
  },
  timeListened: {
    title: (count: number): string =>
      count === 1 ? "minute listened" : "minutes listened",
  },
};

// What a total is compared with, after "que", by the unit of its period: its
// Previous period, or the Recap year before
const FRENCH_BEFORE: Record<string, string> = {
  day: "qu'hier à la même heure",
  week: "qu'au même moment la semaine dernière",
  month: "qu'à la même date le mois dernier",
  year: "qu'à la même date l'an dernier",
  recap: "que le bilan précédent",
};
const frenchThan = (unit: string) =>
  FRENCH_BEFORE[unit] ?? "que la période précédente";

const FRENCH_VERSUS: Record<string, string> = {
  day: "hier",
  week: "semaine dernière",
  month: "mois dernier",
  year: "année dernière",
  recap: "bilan précédent",
};
const frenchVersus = (unit: string) =>
  `vs ${FRENCH_VERSUS[unit] ?? "période précédente"}`;

const fr: typeof en = {
  artistsListened: {
    title: (count) => (count < 2 ? "artiste différent" : "artistes différents"),
  },
  bestArtist: {
    title: "Artiste préféré",
    imageAlt: "Ton artiste préféré",
    listens: "Nombre d'écoutes",
    shortListens: "Écoutes",
    minutes: "Minutes d'écoute",
    shortMinutes: "Minutes",
    songs: "Titres différents",
    shortSongs: "Titres",
  },
  bestSong: {
    title: "Titre préféré",
    imageAlt: "Ton titre préféré",
    listens: "Nombre d'écoutes",
    shortListens: "Écoutes",
    minutes: "Minutes d'écoute",
    shortMinutes: "Minutes",
  },
  differentSongs: {
    title: (count) => (count < 2 ? "titre différent" : "titres différents"),
  },
  keyNumber: {
    short: {
      same: (unit) => `Stable ${frenchVersus(unit)}`,
      aboutSame: (unit) => `Presque stable ${frenchVersus(unit)}`,
      more: (percent, unit) =>
        `${formatPercent(percent)} ${frenchVersus(unit)}`,
      less: (percent, unit) =>
        `${formatPercent(percent)} ${frenchVersus(unit)}`,
    },
    same: (unit) => `Autant ${frenchThan(unit)}`,
    aboutSame: (unit) => `À peu près autant ${frenchThan(unit)}`,
    more: (percent, unit) =>
      `${formatPercent(percent)} de plus ${frenchThan(unit)}`,
    less: (percent, unit) =>
      `${formatPercent(percent)} de moins ${frenchThan(unit)}`,
  },
  songsListened: {
    title: (count) => (count < 2 ? "titre écouté" : "titres écoutés"),
  },
  timeListened: {
    title: (count) => (count < 2 ? "minute d'écoute" : "minutes d'écoute"),
  },
};

export const texts = translated(en, fr);
