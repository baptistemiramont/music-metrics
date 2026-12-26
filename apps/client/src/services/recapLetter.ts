// The letter of a recap: its recap year told in a few sentences, each left
// out when its numbers are missing, to read at the end of its page or to
// copy.
import type { RankedBy, Recap } from "@music-metrics/contract";
import { translated } from "./language.ts";
import { formatPercent, plural } from "./numbers.ts";
import { formatDay } from "./statsDays.ts";

// A piece of a sentence: text, a name, or a figure, as a number with its
// noun or an hour
export type Part = string | { name: string } | { figure: string };
export type Sentence = Part[];
export type Paragraph = Sentence[];

export interface Letter {
  title: string;
  paragraphs: Paragraph[];
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

// The time listened beside the recap year before, as a percentage more or
// less, 0 about as much
type Change = number;

const en = {
  title: (year: number) => `Your ${year} in a few words`,
  hours: (hours: number) => plural(hours, "hour"),
  minutes: (minutes: number) => plural(minutes, "minute"),
  listens: (listens: number) => plural(listens, "listen"),
  listened: (time: string, change: Change | null): Sentence => [
    "You listened for ",
    { figure: time },
    change === null
      ? "."
      : change === 0
        ? ", about as much as last recap."
        : `, ${formatPercent(Math.abs(change))} ${change > 0 ? "more" : "less"} than last recap.`,
  ],
  topArtist: (artist: string, value: string, song?: string): Sentence => [
    { name: artist },
    " was your top artist with ",
    { figure: value },
    ...(song ? [", and ", { name: song }, " your top song."] : ["."]),
  ],
  topAlbum: (album: string): Sentence => [
    "Your top album was ",
    { name: album },
    ".",
  ],
  goldenHour: (hour: string, percent: number, rankedBy: RankedBy): Sentence => [
    "Your golden hour was ",
    { figure: hour },
    `, with ${formatPercent(percent)} of your ${rankedBy === "number" ? "listens" : "time listened"}.`,
  ],
  discovered: (artists: number, mostPlayed?: string): Sentence => [
    "You discovered ",
    { figure: plural(artists, "artist") },
    ...(mostPlayed
      ? [", and ", { name: mostPlayed }, " stuck the most."]
      : ["."]),
  ],
  topRelease: (album: string): Sentence => [
    { name: album },
    " was your top release of this recap year.",
  ],
  streak: (days: number, start: string, end: string): Sentence => [
    "Your longest streak lasted ",
    { figure: plural(days, "day") },
    ` in a row, from ${start} to ${end}.`,
  ],
  topGenre: (genre: string): Sentence => [
    "Your top genre was ",
    { name: genre },
    ".",
  ],
};

const fr: typeof en = {
  title: (year) => `Ton ${year} en quelques mots`,
  hours: (hours) => plural(hours, "heure"),
  minutes: (minutes) => plural(minutes, "minute"),
  listens: (listens) => plural(listens, "écoute"),
  listened: (time, change) => [
    "Tu as écouté ",
    { figure: time },
    " de musique",
    change === null
      ? "."
      : change === 0
        ? ", à peu près autant que le bilan précédent."
        : `, ${formatPercent(Math.abs(change))} de ${change > 0 ? "plus" : "moins"} que le bilan précédent.`,
  ],
  topArtist: (artist, value, song) => [
    { name: artist },
    " a été ton artiste le plus écouté avec ",
    { figure: value },
    ...(song ? [", et ", { name: song }, " ton titre le plus écouté."] : ["."]),
  ],
  topAlbum: (album) => [
    "Ton album le plus écouté a été ",
    { name: album },
    ".",
  ],
  goldenHour: (hour, percent, rankedBy) => [
    "Ton heure de pointe était ",
    { figure: hour },
    `, avec ${formatPercent(percent)} ${rankedBy === "number" ? "de tes écoutes" : "de ton temps d'écoute"}.`,
  ],
  discovered: (artists, mostPlayed) => [
    "Tu as découvert ",
    { figure: plural(artists, "artiste") },
    ...(mostPlayed
      ? [", et ", { name: mostPlayed }, " est celui qui est le plus resté."]
      : ["."]),
  ],
  topRelease: (album) => [
    "Ta sortie la plus écoutée de cette année du bilan a été ",
    { name: album },
    ".",
  ],
  streak: (days, start, end) => [
    "Ta plus longue série a duré ",
    { figure: plural(days, "jour") },
    ` d'affilée, du ${start} au ${end}.`,
  ],
  topGenre: (genre) => [
    "Ton genre le plus écouté a été ",
    { name: genre },
    ".",
  ],
};

const texts = translated(en, fr);

// In hours, in minutes under an hour
function timeListened(durationMs: number) {
  const t = texts();
  return durationMs < HOUR
    ? t.minutes(Math.floor(durationMs / MINUTE))
    : t.hours(Math.round(durationMs / HOUR));
}

const changeOf = (before: number, now: number): Change =>
  Math.round(((now - before) / before) * 100);

// The listens or the minutes, as the recap ranks
const rankedValue = (rankedBy: RankedBy, count: number, durationMs: number) =>
  rankedBy === "number"
    ? texts().listens(count)
    : texts().minutes(Math.floor(durationMs / MINUTE));

const hourOfDay = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

// The sentences whose numbers are there, the others given as nothing
const kept = (sentences: (Sentence | "" | false | null | undefined)[]) =>
  sentences.filter((sentence): sentence is Sentence => !!sentence);

export function recapLetter(year: number, recap: Recap): Letter {
  const t = texts();
  const { rankedBy, totals, previous, tops, goldenHour, longestStreak } = recap;
  const topArtist = tops.artists[0];
  const artistName = topArtist?.artist?.name;
  const albumName = tops.albums[0]?.album?.name;
  const discovered = recap.discoveries.artists[0]?.artist?.name;
  const release = recap.releases?.[0]?.album.name;
  const genre = tops.genres?.[0]?.id;

  const paragraphs = [
    kept([
      t.listened(
        timeListened(totals.durationMs),
        previous && previous.durationMs > 0
          ? changeOf(previous.durationMs, totals.durationMs)
          : null,
      ),
      topArtist &&
        artistName &&
        t.topArtist(
          artistName,
          rankedValue(rankedBy, topArtist.count, topArtist.duration_ms),
          tops.songs[0]?.track?.name,
        ),
      albumName && t.topAlbum(albumName),
    ]),
    kept([
      goldenHour &&
        t.goldenHour(
          hourOfDay(goldenHour.hour),
          Math.round(goldenHour.share * 100),
          rankedBy,
        ),
      totals.newArtists > 0 && t.discovered(totals.newArtists, discovered),
      release && t.topRelease(release),
      longestStreak &&
        longestStreak.days > 1 &&
        t.streak(
          longestStreak.days,
          formatDay(longestStreak.start),
          formatDay(longestStreak.end),
        ),
      genre && t.topGenre(genre),
    ]),
  ];
  return {
    title: t.title(year),
    paragraphs: paragraphs.filter((sentences) => sentences.length > 0),
  };
}

const asText = (part: Part) =>
  typeof part === "string" ? part : "name" in part ? part.name : part.figure;

// The letter as text to copy, its title first
export const letterText = ({ title, paragraphs }: Letter) =>
  [
    title,
    ...paragraphs.map((sentences) =>
      sentences.map((parts) => parts.map(asText).join("")).join(" "),
    ),
  ].join("\n\n");
