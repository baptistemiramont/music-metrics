import { RankedBy, Recap } from "../../services/apis/recap";
import { translated } from "../../services/language";
import {
  formatNumber,
  formatPercent,
  getPercentMore,
  plural,
} from "../../services/numbers";
import { sharedTexts } from "../../services/sharedTexts";
import { msToMinutes } from "../../services/stats";
import { compact, getImage } from "../../services/tools";
import { RecapImageData } from "./recapImage";
import { formatDay } from "../../services/statsDays";

const en = {
  page: {
    title: (year: number) => `Recap ${year}`,
    range: (year: number) => `1 December ${year - 1} to 30 November ${year}`,
    // Before a year is chosen
    yearly: "Your listening from 1 December to 30 November",
    unreadable: "This recap cannot be read.",
    loading:
      "Loading your recap, counting it the first time can take a bit of time",
    underWay: (year: number) =>
      `Your first recap opens on 1 December ${year}, once a whole recap year of listening is over.`,
    countedAgain: (year: number) => `Recap ${year} counted again`,
    notCountedAgain: (year: number) =>
      `Could not count the recap ${year} again`,
    noImage: "Could not make the image of the recap",
    share: "Share image",
    countedOn: (date: string) =>
      `Counted on ${date}, with the listens known then`,
    countAgain: "Count again",
    nothing: "Nothing was listened to in this recap year.",
    songsListened: "Songs listened",
    timeListened: "Time listened",
    minutes: "minutes",
    artistsListened: "Artists listened",
    differentSongs: "Different songs",
    new: (count: number) => `${formatNumber(count)} new`,
  },
  // "18% of the listens"
  shareOf: (rankedBy: RankedBy, percent: number) =>
    `${formatPercent(percent)} of the ${rankedBy === "number" ? "listens" : "time listened"}`,
  comparison: {
    same: "About the same as last recap",
    more: (percent: number) => `${formatPercent(percent)} more than last recap`,
    less: (percent: number) => `${formatPercent(percent)} less than last recap`,
  },
  image: {
    listened: "Listened",
    topAlbum: "Top album",
    goldenHour: (share: string) => `Golden hour, ${share}`,
    newArtists: "New artists",
    fileName: (year: number) => `music-metrics-recap-${year}.png`,
  },
  top: {
    new: "New",
    before: (rank: number) => `#${rank} in the recap before`,
    seeAll: "See all",
    left: "Out of the top since the recap before",
    // While the top is folded
    leftCount: (count: number) =>
      `${formatNumber(count)} out of the top since the recap before`,
    // "#2 → #72", from its rank the recap year before
    leftRank: (previousRank: number, rank: number | null) =>
      `#${previousRank} → ${rank === null ? "not played" : `#${rank}`}`,
  },
  hooks: { empty: "No song hooked you in this recap year" },
  dives: { empty: "You did not dive into an artist in this recap year" },
  releases: {
    title: "Out this recap year",
    info: "Albums and singles that came out in this recap year and that you listened to in it, compilations left out",
    empty: "No release of this recap year heard",
  },
  letter: {
    copy: "Copy text",
    copied: "Text copied",
    notCopied: "Could not copy the text",
    topArtist: "Top artist",
    topSong: "Top song",
    topAlbum: "Top album",
  },
  genres: {
    title: "Top genres",
    info: (percent: number) =>
      `The genres of the main artist of each listen, known for ${formatPercent(percent)} of the listens`,
    countAgain: "Count this recap again to see its genres",
    none: "No genre known yet",
  },
  discoveries: {
    songs: "Songs discovered",
    artists: "Artists discovered",
    info: (days: number) =>
      `First heard in this recap year, and still played ${formatNumber(days)} days later`,
    none: "None in this recap year",
    firstHeard: (day: string) => `First heard on ${day}`,
  },
  moments: {
    busiestDay: "Busiest day",
    longestStreak: "Longest streak",
    goldenHour: "Golden hour",
    days: (start: string, end: string) => `${start} to ${end}`,
  },
  months: { title: "Time listened per month" },
};

// "1er" then "2e", the places of a top
const frenchPlace = (rank: number) =>
  rank === 1 ? "1er" : `${formatNumber(rank)}e`;

const fr: typeof en = {
  page: {
    title: (year) => `Bilan ${year}`,
    range: (year) => `Du 1er décembre ${year - 1} au 30 novembre ${year}`,
    yearly: "Ton écoute du 1er décembre au 30 novembre",
    unreadable: "Impossible de lire ce bilan.",
    loading:
      "Chargement de ton bilan, le premier calcul peut prendre un peu de temps",
    underWay: (year) =>
      `Ton premier bilan arrive le 1er décembre ${year}, une fois toute une année du bilan écoulée.`,
    countedAgain: (year) => `Bilan ${year} recalculé`,
    notCountedAgain: (year) => `Impossible de recalculer le bilan ${year}`,
    noImage: "Impossible de créer l'image du bilan",
    share: "Partager l'image",
    countedOn: (date) =>
      `Calculé le ${date}, avec les écoutes connues à ce moment-là`,
    countAgain: "Recalculer",
    nothing: "Rien n'a été écouté pendant cette année du bilan.",
    songsListened: "Titres écoutés",
    timeListened: "Temps d'écoute",
    minutes: "minutes",
    artistsListened: "Artistes écoutés",
    differentSongs: "Titres différents",
    new: (count) => plural(count, "nouveau", "nouveaux"),
  },
  shareOf: (rankedBy, percent) =>
    `${formatPercent(percent)} ${rankedBy === "number" ? "des écoutes" : "du temps d'écoute"}`,
  comparison: {
    same: "À peu près autant que le bilan précédent",
    more: (percent) =>
      `${formatPercent(percent)} de plus que le bilan précédent`,
    less: (percent) =>
      `${formatPercent(percent)} de moins que le bilan précédent`,
  },
  image: {
    listened: "Temps d'écoute",
    topAlbum: "Top album",
    goldenHour: (share) => `Heure de pointe, ${share}`,
    newArtists: "Nouveaux artistes",
    fileName: (year) => `music-metrics-bilan-${year}.png`,
  },
  top: {
    new: "Nouveau",
    before: (rank) => `${frenchPlace(rank)} au bilan précédent`,
    seeAll: "Tout voir",
    left: "Sortis du top depuis le bilan précédent",
    leftCount: (count) =>
      `${plural(count, "sorti", "sortis")} du top depuis le bilan précédent`,
    leftRank: (previousRank, rank) =>
      `${frenchPlace(previousRank)} → ${rank === null ? "pas écouté" : frenchPlace(rank)}`,
  },
  hooks: { empty: "Aucun titre ne t'a accroché pendant cette année du bilan" },
  dives: {
    empty: "Tu n'as plongé dans aucun artiste pendant cette année du bilan",
  },
  releases: {
    title: "Sorties de l'année du bilan",
    info: "Les albums et les singles sortis pendant cette année du bilan et que tu y as écoutés, compilations exclues",
    empty: "Aucune sortie de cette année du bilan écoutée",
  },
  letter: {
    copy: "Copier le texte",
    copied: "Texte copié",
    notCopied: "Impossible de copier le texte",
    topArtist: "Top artiste",
    topSong: "Top titre",
    topAlbum: "Top album",
  },
  genres: {
    title: "Top genres",
    info: (percent) =>
      `Les genres de l'artiste principal de chaque écoute, connus pour ${formatPercent(percent)} des écoutes`,
    countAgain: "Recalcule ce bilan pour voir ses genres",
    none: "Aucun genre connu pour l'instant",
  },
  discoveries: {
    songs: "Titres découverts",
    artists: "Artistes découverts",
    info: (days) =>
      `Découverts pendant cette année du bilan, et encore écoutés ${plural(days, "jour")} plus tard`,
    none: "Aucun pendant cette année du bilan",
    firstHeard: (day) => `Découvert le ${day}`,
  },
  moments: {
    busiestDay: "Journée record",
    longestStreak: "Plus longue série",
    goldenHour: "Heure de pointe",
    days: (start, end) => `Du ${start} au ${end}`,
  },
  months: { title: "Temps d'écoute par mois" },
};

export const texts = translated(en, fr);

export const formatHour = (hour: number) =>
  `${String(hour).padStart(2, "0")}:00`;
export const formatMinutes = (ms: number) =>
  `${formatNumber(msToMinutes(ms))} min`;

export const recapRange = (year: number) => texts().page.range(year);

// The listens or the minutes, as the recap ranks
export const rankedValue = (
  rankedBy: RankedBy,
  listens: number,
  durationMs: number,
) =>
  rankedBy === "number"
    ? sharedTexts().count.listens(listens)
    : formatMinutes(durationMs);

// "18% of the listens"
export const shareOf = (rankedBy: RankedBy, share: number) =>
  texts().shareOf(rankedBy, Math.round(share * 100));

function comparison(previous: number, now: number) {
  const t = texts().comparison;
  const percent = getPercentMore(previous, now);
  if (percent === 0) {
    return t.same;
  }
  return percent > 0 ? t.more(percent) : t.less(Math.abs(percent));
}

// What the image of the recap shows
export function imageOf(year: number, recap: Recap): RecapImageData {
  const t = texts();
  const topAlbum = recap.tops.albums[0]?.album;
  const { longestStreak, goldenHour, busiestDay, previous, rankedBy } = recap;
  return {
    title: t.page.title(year),
    subtitle: recapRange(year),
    artists: recap.tops.artists.map(({ artist }) => ({
      name: artist?.name ?? "",
      image: artist?.images[0]?.url,
    })),
    songs: recap.tops.songs.map(({ track, album }) => ({
      name: track?.name ?? "",
      image: album?.images[0]?.url,
    })),
    facts: compact([
      {
        value: formatMinutes(recap.totals.durationMs),
        label: previous
          ? comparison(previous.durationMs, recap.totals.durationMs)
          : t.image.listened,
      },
      topAlbum
        ? {
            value: topAlbum.name,
            label: t.image.topAlbum,
            image: getImage(topAlbum),
          }
        : undefined,
      longestStreak
        ? {
            value: sharedTexts().count.days(longestStreak.days),
            label: t.moments.longestStreak,
          }
        : undefined,
      goldenHour
        ? {
            value: formatHour(goldenHour.hour),
            label: t.image.goldenHour(shareOf(rankedBy, goldenHour.share)),
          }
        : undefined,
      recap.totals.newArtists > 0
        ? {
            value: formatNumber(recap.totals.newArtists),
            label: t.image.newArtists,
          }
        : undefined,
      busiestDay
        ? { value: formatDay(busiestDay.date), label: t.moments.busiestDay }
        : undefined,
    ]),
  };
}
