import { translated } from "../../services/language";
import { formatPercent, plural } from "../../services/numbers";

const en = {
  trackStats: {
    rankLoading: "Song rank is loading",
    context: "Context",
    listenedOn: "Listened on",
    times: (count: number) => plural(count, "time"),
    timesListened: (count: number): string =>
      count === 1 ? "listen" : "listens",
    topMonths: (song: string) => `Top two months you listened to ${song}`,
    // The listens of a month, and their share of all the listens of the song
    monthListens: (count: number, percent: number) =>
      `${plural(count, "time")} (${formatPercent(percent)} of total time)`,
    recentlyPlayed: "Recently played on",
  },
  firstAndLast: {
    title: "First and last time listened",
    last: "Last listened",
    first: "First listened",
    // After the words above, in bold
    on: (date: string) => ` on ${date}`,
  },
  wrapper: {
    neverListened:
      "You never listened to this song, might be someone else registered",
  },
};

const fr: typeof en = {
  trackStats: {
    rankLoading: "Chargement du classement du titre",
    context: "Contexte",
    listenedOn: "Écouté depuis",
    times: (count: number) => plural(count, "fois", "fois"),
    timesListened: (count: number) => (count < 2 ? "écoute" : "écoutes"),
    topMonths: (song: string) =>
      `Les deux mois où tu as le plus écouté ${song}`,
    monthListens: (count: number, percent: number) =>
      `${plural(count, "fois", "fois")} (${formatPercent(percent)} de ses écoutes)`,
    recentlyPlayed: "Dernières écoutes",
  },
  firstAndLast: {
    title: "Première et dernière écoute",
    last: "Dernière écoute",
    first: "Première écoute",
    on: (date: string) => ` : ${date}`,
  },
  wrapper: {
    neverListened:
      "Tu n'as jamais écouté ce titre, un autre compte l'a peut-être fait",
  },
};

export const texts = translated(en, fr);
