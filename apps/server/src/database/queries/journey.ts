import { Era } from "../../tools/eras";
import { dayNumber } from "../../tools/stretches";
import { AlbumModel, ArtistModel, InfosModel } from "../Models";
import { Listened } from "../schemas/recap";
import { User } from "../schemas/user";
import { dayIn, statsTimezone } from "./days";
import { HookOfPeriod, hooksOfPeriod } from "./habits";
import { RETURN_DAYS, RETURN_LISTENS } from "./discoveries";
import {
  artistErasOf,
  artistMonthsOf,
  genreErasOf,
  genreListensOf,
  monthOfListen,
  notBlacklisted,
} from "./eras";
import { measured, rankedAsTops, rankedByOf } from "./ranking";
import { artistsShown, songsShown } from "./shown";
import {
  basicMatch,
  identifiedMatch,
  perCreditedArtist,
  rankedCreditedArtists,
  unrankedArtists,
} from "./statsTools";

// The whole history of an account, as the music journey tells it: its eras,
// its forgotten favorites, what was always there, the artists heard fast and
// the hooks of each year.

// The artists shown beside a genre era
const GENRE_ERA_ARTISTS = 3;

// What an era spans, whoever led it
type Span = Pick<Era, "key" | "from" | "to">;

const inSpan = (month: string, { from, to }: Span) =>
  month >= from && month <= to;

// A count for each key
type Tally = Map<string, number>;

const add = (tally: Tally, key: string, n: number) =>
  tally.set(key, (tally.get(key) ?? 0) + n);

// The keys counted the most first, by key when they tie
const mostFirst = (tally: Tally) =>
  [...tally.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key]) => key);

// The song most played of each artist era, crediting its artist in its months
const songsOfEras = async (user: User, timezone: string, eras: Span[]) => {
  const artists = [...new Set(eras.map(({ key }) => key))];
  const rows = await InfosModel.aggregate<{
    _id: { month: string; artist: string; song: string };
    plays: number;
  }>([
    notBlacklisted(user),
    { $match: { artistIds: { $in: artists } } },
    identifiedMatch("id"),
    ...perCreditedArtist,
    { $match: { artistIds: { $in: artists } } },
    {
      $group: {
        _id: {
          month: monthOfListen(timezone),
          artist: "$artistIds",
          song: "$id",
        },
        plays: { $sum: 1 },
      },
    },
  ]);
  return eras.map((era) => {
    const plays: Tally = new Map();
    for (const { _id, plays: n } of rows) {
      if (_id.artist === era.key && inSpan(_id.month, era)) {
        add(plays, _id.song, n);
      }
    }
    return mostFirst(plays)[0];
  });
};

// The main artists of a genre era, the most listened to first
const artistsOfGenreEra = (
  genreListens: ReturnType<typeof genreListensOf>,
  era: Span,
) => {
  const listens: Tally = new Map();
  for (const { month, artist, genre, listens: n } of genreListens) {
    if (genre === era.key && inSpan(month, era)) {
      add(listens, artist, n);
    }
  }
  return mostFirst(listens).slice(0, GENRE_ERA_ARTISTS);
};

// The eras of the artists and of the genres over the whole history, in time
// order, between its first and its last month: an artist era with its song
// most played, a genre era with its artists most listened to. Beside them,
// the day of now, which tells the eras going on.
export const getEras = async (user: User, now: Date) => {
  const timezone = statsTimezone(user);
  const today = dayIn(timezone, now);
  const rows = await artistMonthsOf(user, timezone);
  if (rows.length === 0) {
    return { today, first: null, last: null, artists: [], genres: [] };
  }
  const months = rows.map((row) => row._id.month).sort();
  const artistsWithGenres = await ArtistModel.find(
    { id: { $in: [...new Set(rows.map((row) => row._id.artist))] } },
    { _id: 0, id: 1, genres: 1 },
  ).lean();
  // The genre most voted for each artist, which MusicBrainz gives first
  const genreOf = new Map(
    artistsWithGenres.flatMap(({ id, genres }) =>
      genres?.[0] ? [[id, genres[0]] as const] : [],
    ),
  );

  const artistEras = artistErasOf(user, rows);
  const genreListens = genreListensOf(rows, genreOf);
  const genreEras = genreErasOf(rows, genreOf).map((era) => ({
    ...era,
    artists: artistsOfGenreEra(genreListens, era),
  }));
  const songs = await songsOfEras(user, timezone, artistEras);
  const [artistDetails, songDetails] = await Promise.all([
    artistsShown([
      ...artistEras.map(({ key }) => key),
      ...genreEras.flatMap(({ artists }) => artists),
    ]),
    songsShown(songs.flatMap((song) => (song ? [song] : []))),
  ]);
  const songShown = (id: string | undefined) => {
    const song = id && songDetails.get(id);
    return song ? { id, ...song } : null;
  };

  return {
    today,
    first: months[0]!,
    last: months.at(-1)!,
    artists: artistEras.flatMap(({ key, ...era }, i) => {
      const artist = artistDetails.get(key);
      return artist ? [{ ...era, artist, song: songShown(songs[i]) }] : [];
    }),
    genres: genreEras.map(({ key, artists, ...era }) => ({
      ...era,
      genre: key,
      artists: artists.flatMap((id) => artistDetails.get(id) ?? []),
    })),
  };
};

// What a list of the journey holds
export const JOURNEY_ITEMS = ["songs", "artists"] as const;
export type JourneyItems = (typeof JOURNEY_ITEMS)[number];

// The listens of each song, or of each credited artist but those that rank
// nowhere, in each month of the whole history up to now, months of the time
// zone
const itemMonths = (
  user: User,
  items: JourneyItems,
  timezone: string,
  now: Date,
) => {
  const songs = items === "songs";
  return [
    ...basicMatch(user._id, new Date(0), now),
    ...(songs ? [identifiedMatch("id")] : rankedCreditedArtists(user)),
    {
      $group: {
        _id: {
          item: songs ? "$id" : "$artistIds",
          month: monthOfListen(timezone),
        },
        listens: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
        last: { $max: "$played_at" },
      },
    },
  ];
};

// The items as the lists show them, in the order given
const shownItems = async <Item extends { _id: string }>(
  items: JourneyItems,
  listed: Item[],
) => {
  const ids = listed.map(({ _id }) => _id);
  if (items === "songs") {
    const songs = await songsShown(ids);
    return listed.flatMap(({ _id, ...item }) => {
      const song = songs.get(_id);
      return song ? [{ id: _id, ...item, ...song }] : [];
    });
  }
  const artists = await artistsShown(ids);
  return listed.flatMap(({ _id, ...item }) => {
    const artist = artists.get(_id);
    return artist ? [{ id: _id, ...item, artist }] : [];
  });
};

// How long a favorite was not played to be forgotten
export const QUIET_FOR = ["3m", "6m", "1y"] as const;
export type QuietFor = (typeof QUIET_FOR)[number];

// The days without a listen a favorite needs to be forgotten. After 6 months
// of them, its next listen is a return.
const QUIET_DAYS: Record<QuietFor, number> = {
  "3m": 91,
  "6m": RETURN_DAYS,
  "1y": 365,
};

interface Favorite extends Listened {
  _id: string;
  last: Date;
  // "YYYY-MM", the month of its most listens, the earliest of those tied
  mostIn: string;
}

// The songs or the artists with RETURN_LISTENS listens at least and none for
// the days chosen up to now, days of the time zone of the statistics, ranked
// as the tops rank them, the limit first or all of them.
export const getForgottenFavorites = async (
  user: User,
  items: JourneyItems,
  quietFor: QuietFor,
  now: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const favorites = await InfosModel.aggregate<Favorite>([
    ...itemMonths(user, items, timezone, now),
    // The month of the most listens first, for $first
    { $sort: { listens: -1, "_id.month": 1 } },
    {
      $group: {
        _id: "$_id.item",
        listens: { $sum: "$listens" },
        durationMs: { $sum: "$durationMs" },
        last: { $max: "$last" },
        mostIn: { $first: "$_id.month" },
      },
    },
    {
      $match: {
        listens: { $gte: RETURN_LISTENS },
        $expr: {
          $gte: [
            {
              $dateDiff: {
                startDate: "$last",
                endDate: now,
                unit: "day",
                timezone,
              },
            },
            QUIET_DAYS[quietFor],
          ],
        },
      },
    },
  ]);
  const listed = rankedAsTops(user, favorites).slice(
    0,
    limit ?? favorites.length,
  );

  return {
    count: favorites.length,
    items: await shownItems(
      items,
      listed.map(({ _id, listens, durationMs, last, mostIn }) => ({
        _id,
        listens,
        durationMs,
        lastHeardOn: dayIn(timezone, last),
        mostIn,
      })),
    ),
  };
};

// What is always there was played in ALWAYS_THERE_MONTHS different months at
// least, a year's worth
const ALWAYS_THERE_MONTHS = 12;

interface AlwaysThere extends Listened {
  _id: string;
  months: number;
  // "YYYY-MM", the first month it was played in
  since: string;
}

// The songs or the artists played in the most different months, months of the
// time zone of the statistics, ALWAYS_THERE_MONTHS at least, then ranked as
// the tops rank them, the limit first or all of them.
export const getAlwaysThere = async (
  user: User,
  items: JourneyItems,
  now: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const rankedBy = rankedByOf(user);
  const found = await InfosModel.aggregate<AlwaysThere>([
    ...itemMonths(user, items, timezone, now),
    {
      $group: {
        _id: "$_id.item",
        months: { $sum: 1 },
        listens: { $sum: "$listens" },
        durationMs: { $sum: "$durationMs" },
        since: { $min: "$_id.month" },
      },
    },
    { $match: { months: { $gte: ALWAYS_THERE_MONTHS } } },
  ]);
  const listed = found
    .sort(
      (a, b) =>
        b.months - a.months ||
        measured(rankedBy, b) - measured(rankedBy, a) ||
        a._id.localeCompare(b._id),
    )
    .slice(0, limit ?? found.length);

  return { count: found.length, items: await shownItems(items, listed) };
};

// Spotify's "Various Artists", the first artist of most compilations
const VARIOUS_ARTISTS = "0LyfQWJT6nXafLPZqxe9Of";
// An artist is heard fast over FAST_RELEASES releases at least
const FAST_RELEASES = 3;
// A release date to the day, the one a release delay needs
const RELEASE_DAY = /^\d{4}-\d{2}-\d{2}$/;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]!
    : Math.round((sorted[middle - 1]! + sorted[middle]!) / 2);
};

// The release delays of the albums and singles that name each artist first, in
// days of the time zone of the statistics: released on a known day, on the
// day of the first listen of the account or later. Compilations are left out,
// as are the releases of Various Artists and those first heard before they
// came out (Spotify gave their song another album).
const releaseDelaysOf = async (user: User, timezone: string, now: Date) => {
  const firsts = await InfosModel.aggregate<{ _id: string; first: Date }>([
    ...basicMatch(user._id, new Date(0), now),
    { $group: { _id: "$albumId", first: { $min: "$played_at" } } },
  ]);
  const delays = new Map<string, number[]>();
  if (firsts.length === 0) {
    return delays;
  }
  const historyStart = dayIn(
    timezone,
    new Date(Math.min(...firsts.map(({ first }) => first.getTime()))),
  );
  const albums = await AlbumModel.find(
    {
      id: { $in: firsts.map(({ _id }) => _id) },
      album_type: { $ne: "compilation" },
    },
    { _id: 0, id: 1, release_date: 1, artists: 1 },
  ).lean();
  const firstOf = new Map(firsts.map(({ _id, first }) => [_id, first]));
  const leftOut = new Set([...unrankedArtists(user), VARIOUS_ARTISTS]);
  for (const { id, release_date: released, artists } of albums) {
    const artist = artists[0];
    if (
      !artist ||
      leftOut.has(artist) ||
      !RELEASE_DAY.test(released ?? "") ||
      released < historyStart
    ) {
      continue;
    }
    const delay =
      dayNumber(dayIn(timezone, firstOf.get(id)!)) - dayNumber(released);
    if (delay >= 0) {
      delays.set(artist, [...(delays.get(artist) ?? []), delay]);
    }
  }
  return delays;
};

// The artists heard the fastest by the median release delay of the albums and
// singles that name them first, FAST_RELEASES at least, those with more releases first
// when they tie, the limit first or all of them, with how many were heard on
// the day they came out.
export const getFastestArtists = async (
  user: User,
  now: Date,
  limit?: number,
) => {
  const delays = await releaseDelaysOf(user, statsTimezone(user), now);
  const ranked = [...delays.entries()]
    .filter(([, days]) => days.length >= FAST_RELEASES)
    .map(([_id, days]) => ({
      _id,
      releases: days.length,
      medianDays: median(days),
      dayOne: days.filter((delay) => delay === 0).length,
    }))
    .sort(
      (a, b) =>
        a.medianDays - b.medianDays ||
        b.releases - a.releases ||
        a._id.localeCompare(b._id),
    );

  return {
    count: ranked.length,
    items: await shownItems("artists", ranked.slice(0, limit ?? ranked.length)),
  };
};

// The hooks shown for each year
const HOOKS_PER_YEAR = 3;

// The HOOKS_PER_YEAR strongest first hooks of each year up to now, years of
// the time zone of the statistics, the latest year first.
export const getHooksPerYear = async (user: User, now: Date) => {
  const byYear = new Map<number, HookOfPeriod[]>();
  for (const hook of await hooksOfPeriod(user, new Date(0), now, now)) {
    const year = Number(hook.start.slice(0, 4));
    const hooks = byYear.get(year) ?? [];
    if (hook.kind === "first" && hooks.length < HOOKS_PER_YEAR) {
      byYear.set(year, [...hooks, hook]);
    }
  }
  const years = [...byYear.entries()].sort(([a], [b]) => b - a);
  const shown = await songsShown(
    years.flatMap(([, hooks]) => hooks.map(({ id }) => id)),
  );
  return years.map(([year, hooks]) => ({
    year,
    hooks: hooks.flatMap(({ id, start, weeks, plays }) => {
      const song = shown.get(id);
      return song ? [{ id, start, weeks, plays, ...song }] : [];
    }),
  }));
};
