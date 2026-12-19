import { translated } from "../../services/language";
import { formatPercent } from "../../services/numbers";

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

const en = {
  artistsListened: {
    title: "Artists listened",
    // After the number of artists
    different: (_count: number) => "different",
  },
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
  differentSongs: { title: "Different songs" },
  // unit: the period compared, as the interval names it ("day", "week",
  // "month", "year", "period"), or "recap"
  keyNumber: {
    same: (unit: string) => `Same as ${englishBefore(unit)}`,
    aboutSame: (unit: string) => `About the same as ${englishBefore(unit)}`,
    more: (percent: number, unit: string) =>
      `${formatPercent(percent)} more than ${englishBefore(unit)}`,
    less: (percent: number, unit: string) =>
      `${formatPercent(percent)} less than ${englishBefore(unit)}`,
  },
  songsListened: { title: "Songs listened" },
  timeListened: { title: "Time listened", minutes: "minutes" },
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

const fr: typeof en = {
  artistsListened: {
    title: "Artistes écoutés",
    different: (count) => (count < 2 ? "différent" : "différents"),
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
  differentSongs: { title: "Titres différents" },
  keyNumber: {
    same: (unit) => `Autant ${frenchThan(unit)}`,
    aboutSame: (unit) => `À peu près autant ${frenchThan(unit)}`,
    more: (percent, unit) =>
      `${formatPercent(percent)} de plus ${frenchThan(unit)}`,
    less: (percent, unit) =>
      `${formatPercent(percent)} de moins ${frenchThan(unit)}`,
  },
  songsListened: { title: "Titres écoutés" },
  timeListened: { title: "Temps d'écoute", minutes: "minutes" },
};

export const texts = translated(en, fr);
