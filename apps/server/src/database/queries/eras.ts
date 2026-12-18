import {
  ERA_MIN_SHARE,
  findEras,
  GENRE_ERA_MIN_SHARE,
  monthRange,
} from "../../tools/eras";
import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import { onFirstRow, perCreditedArtist, unrankedArtists } from "./statsTools";

// The eras over the whole history, found against all the listening without
// the blacklisted listens.

// A month of a credited artist: plays, the listens the artist is credited on,
// and listens, those where they are the main artist, so that summed over the
// artists of the month each listen counts once.
export type ArtistMonth = {
  _id: { month: string; artist: string };
  plays: number;
  listens: number;
};

// All the listening of the account without the blacklisted listens
export const notBlacklisted = (user: User) => ({
  $match: { owner: user._id, blacklistedBy: { $exists: 0 } },
});

// The month of a listen, "YYYY-MM" in the time zone, in an aggregation
export const monthOfListen = (timezone: string) => ({
  $dateToString: { format: "%Y-%m", date: "$played_at", timezone },
});

// The months of each credited artist, over the whole history
export const artistMonthsOf = (user: User, timezone: string) =>
  InfosModel.aggregate<ArtistMonth>([
    notBlacklisted(user),
    ...perCreditedArtist,
    {
      $group: {
        _id: { month: monthOfListen(timezone), artist: "$artistIds" },
        plays: { $sum: 1 },
        listens: { $sum: onFirstRow(1) },
      },
    },
  ]);

// Every month from the first to the last, and the listens of each
const monthsOf = (rows: ArtistMonth[]) => {
  const sorted = rows.map((row) => row._id.month).sort();
  const range = monthRange(sorted[0]!, sorted.at(-1)!);
  const index = new Map(range.map((month, i) => [month, i]));
  const totals = range.map(() => 0);
  for (const { _id, listens } of rows) {
    totals[index.get(_id.month)!]! += listens;
  }
  return { range, index, totals };
};

// The eras of the artists, a listen counting for each of its credited
// artists. The artists that rank nowhere, the unidentified local one and the
// blacklisted ones even where featured, count in the totals but never lead.
export const artistErasOf = (user: User, rows: ArtistMonth[]) => {
  if (rows.length === 0) {
    return [];
  }
  const { range, index, totals } = monthsOf(rows);
  const byArtist = range.map(() => new Map<string, number>());
  const unranked = new Set(unrankedArtists(user));
  for (const { _id, plays } of rows) {
    if (!unranked.has(_id.artist)) {
      byArtist[index.get(_id.month)!]!.set(_id.artist, plays);
    }
  }
  return findEras(range, byArtist, totals, ERA_MIN_SHARE);
};

// The listens of each month that count for a genre: a listen counts for the
// genre most voted for its main artist only. Counted for each of them, the
// genres of an artist would tie and none would lead. genreOf: the genre of
// each artist.
export const genreListensOf = (
  rows: ArtistMonth[],
  genreOf: Map<string, string>,
) =>
  rows.flatMap(({ _id: { month, artist }, listens }) => {
    const genre = genreOf.get(artist);
    return genre && listens > 0 ? [{ month, artist, genre, listens }] : [];
  });

// The eras of the genres, their listens as genreListensOf counts them
export const genreErasOf = (
  rows: ArtistMonth[],
  genreOf: Map<string, string>,
) => {
  if (rows.length === 0) {
    return [];
  }
  const { range, index, totals } = monthsOf(rows);
  const byGenre = range.map(() => new Map<string, number>());
  for (const { month, genre, listens } of genreListensOf(rows, genreOf)) {
    const counts = byGenre[index.get(month)!]!;
    counts.set(genre, (counts.get(genre) ?? 0) + listens);
  }
  return findEras(range, byGenre, totals, GENRE_ERA_MIN_SHARE);
};
