import { translated } from "../../services/language";
import { formatNumber, formatPercent, plural } from "../../services/numbers";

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
  // unit: the period compared to, as the interval names it ("day", "week",
  // "month", "year", "period"), or "recap"
  keyNumber: {
    same: (unit: string) => `Same as last ${unit}`,
    aboutSame: (unit: string) => `About the same as last ${unit}`,
    more: (percent: number, unit: string) =>
      `${formatPercent(percent)} more than last ${unit}`,
    less: (percent: number, unit: string) =>
      `${formatPercent(percent)} less than last ${unit}`,
  },
  songsListened: {
    title: "Songs listened",
    different: (count: number) => `${formatNumber(count)} different`,
  },
  timeListened: { title: "Time listened", minutes: "minutes" },
};

// The period before, after "que", by its unit
const FRENCH_BEFORE: Record<string, string> = {
  day: "qu'hier",
  week: "que la semaine dernière",
  month: "que le mois dernier",
  year: "que l'an dernier",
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
  keyNumber: {
    same: (unit) => `Autant ${frenchThan(unit)}`,
    aboutSame: (unit) => `À peu près autant ${frenchThan(unit)}`,
    more: (percent, unit) =>
      `${formatPercent(percent)} de plus ${frenchThan(unit)}`,
    less: (percent, unit) =>
      `${formatPercent(percent)} de moins ${frenchThan(unit)}`,
  },
  songsListened: {
    title: "Titres écoutés",
    different: (count) => plural(count, "différent"),
  },
  timeListened: { title: "Temps d'écoute", minutes: "minutes" },
};

export const texts = translated(en, fr);
