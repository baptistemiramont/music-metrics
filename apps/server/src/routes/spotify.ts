import { Router } from "express";
import { z } from "zod";

import {
  getTrackBySpotifyId,
  getSongs,
  getSongsPer,
  getMostListenedSongs,
  getMostListenedArtist,
  getTimePer,
  albumDateRatio,
  featRatio,
  differentArtistsPer,
  getDayRepartition,
  getLongestListeningSession,
  getBest,
  ItemType,
  getBestOfHour,
  getArtistSongs,
  getArtists,
  getRemovedListens,
  countRemovedListens,
  removeListens,
  restoreListens,
} from "../database";
import {
  CollaborativeMode,
  getCollaborativeBestAlbums,
  getCollaborativeBestArtists,
  getCollaborativeBestSongs,
} from "../database/queries/collaborative";
import {
  getExploration,
  getLastingDiscoveries,
  getLateDiscoveries,
  getNewArtists,
  getNewSongs,
  getReleases,
  getReturns,
} from "../database/queries/discoveries";
import {
  getDeepDives,
  getHookedSongs,
  getHooksOfPeriod,
  getListeningDays,
  getPartOfDay,
  PART_LISTS,
  getPartsOfDay,
  getTypicalWeek,
  getVariety,
} from "../database/queries/habits";
import {
  getAlwaysThere,
  getEras,
  getFastestArtists,
  getForgottenFavorites,
  getHooksPerYear,
  JOURNEY_ITEMS,
  QUIET_FOR,
} from "../database/queries/journey";
import { getOnThisDay } from "../database/queries/onThisDay";
import {
  generateRecap,
  getRecap,
  openRecapYearsOf,
  recapYearUnderWay,
} from "../database/queries/recap";
import {
  getArtistShares,
  getGenres,
  getReleaseYearList,
  getReleaseYearsPer,
  RELEASE_YEAR_LISTS,
} from "../database/queries/taste";
import { DateFormatter, intervalToDisplay } from "../tools/date";
import {
  MalformedError,
  MusicMetricsError,
  NotFoundError,
} from "../tools/errors/error";
import { isLocalId } from "../tools/localFiles";
import { PARTS_OF_DAY } from "../tools/partsOfDay";
import {
  affinityAllowed,
  assertAffinityAllowed,
  isLoggedOrGuest,
  logged,
  validate,
  withHttpClient,
} from "../tools/middleware";
import { uniq } from "../tools/arrays";
import { SpotifyRequest, LoggedRequest, Timesplit } from "../tools/types";
import { listLimit, toDate, toNumber } from "../tools/zod";

export const router = Router();

const playSchema = z.object({ id: z.string() });

router.post("/play", logged, withHttpClient, async (req, res) => {
  const { client } = req as SpotifyRequest;
  const { id } = validate(req.body, playSchema);

  const track = await getTrackBySpotifyId(id);
  if (!track || track.is_local) {
    throw new MalformedError();
  }
  await client.playTrack(track.uri);
  res.status(200).end();
});

// The order a list is asked in: the column it is sorted by, which way, the
// text its items are searched for and the genre they are narrowed to.
const listOrder = <S extends string>(
  sorts: readonly [S, ...S[]],
  order: "asc" | "desc",
) =>
  z.object({
    sort: z.enum(sorts).default(sorts[0]),
    order: z.enum(["asc", "desc"]).default(order),
    search: z.string().trim().max(64).optional(),
    genre: z.string().max(128).optional(),
  });

const gethistorySchema = z
  .object({
    number: z.preprocess(toNumber, z.number().max(20)),
    offset: z.preprocess(toNumber, z.number()),
    start: z.preprocess(toDate, z.date().optional()),
    end: z.preprocess(toDate, z.date().optional()),
  })
  .extend(listOrder(["date", "duration"] as const, "desc").shape);

router.get("/gethistory", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { number, offset, start, end, sort, order, search, genre } = validate(
    req.query,
    gethistorySchema,
  );

  const tracks = await getSongs(
    user._id.toString(),
    offset,
    number,
    start && end ? { start, end } : undefined,
    { sort, order, search, genre },
  );
  res.status(200).send(tracks);
});

const pageSchema = gethistorySchema.pick({ number: true, offset: true });

// The listens the account removed, the latest first, a page at a time.
router.get("/removed-listens", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { number, offset } = validate(req.query, pageSchema);

  const listens = await getRemovedListens(user._id.toString(), offset, number);
  res.status(200).send(listens);
});

router.get("/removed-listens/count", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const count = await countRemovedListens(user._id.toString());
  res.status(200).send({ count });
});

// The listens of the account to remove or to restore, the ones of other
// accounts left alone.
const listenIdsSchema = z.object({
  ids: z
    .array(z.string().regex(/^[0-9a-f]{24}$/))
    .min(1)
    .max(1000),
});

router.post("/listens/remove", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { ids } = validate(req.body, listenIdsSchema);

  await removeListens(user._id.toString(), ids);
  res.status(204).end();
});

router.post("/listens/restore", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { ids } = validate(req.body, listenIdsSchema);

  await restoreListens(user._id.toString(), ids);
  res.status(204).end();
});

router.post("/listens/restore-all", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  await restoreListens(user._id.toString());
  res.status(204).end();
});

// The period of a statistic: from start to end, or to now.
const interval = z.object({
  start: z.preprocess(toDate, z.date()),
  end: z.preprocess(
    toDate,
    z.date().default(() => new Date()),
  ),
});

const intervalPerSchema = interval.extend({
  timeSplit: z.enum(Timesplit).default(Timesplit.day),
});

router.get("/listened_to", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getSongsPer(user, start, end);
  if (result.length > 0) {
    res.status(200).send({ count: result[0].count });
    return;
  }
  res.status(200).send({ count: 0 });
});

// A route for the statistics of a period split by hour, day, week, month or
// year, or not split at all.
function statsPerTimesplitRoute(
  path: string,
  getStats: (
    user: LoggedRequest["user"],
    start: Date,
    end: Date,
    timeSplit: Timesplit,
  ) => Promise<unknown>,
) {
  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end, timeSplit } = validate(req.query, intervalPerSchema);

    const result = await getStats(user, start, end, timeSplit);
    res.status(200).send(result);
  });
}

statsPerTimesplitRoute("/most_listened", getMostListenedSongs);
statsPerTimesplitRoute("/most_listened_artist", getMostListenedArtist);
statsPerTimesplitRoute("/songs_per", getSongsPer);
statsPerTimesplitRoute("/time_per", getTimePer);
statsPerTimesplitRoute("/album_date_ratio", albumDateRatio);
statsPerTimesplitRoute("/feat_ratio", featRatio);
statsPerTimesplitRoute("/different_artists_per", differentArtistsPer);

router.get("/time_per_hour_of_day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getDayRepartition(user, start, end);
  res.status(200).send(result);
});

const intervalPerSchemaNbOffset = interval.extend({
  nb: z.preprocess(toNumber, z.number().min(1).max(30)),
  offset: z.preprocess(toNumber, z.number().min(0).default(0)),
});

const topItems: [string, ItemType][] = [
  ["/top/songs", ItemType.track],
  ["/top/artists", ItemType.artist],
  ["/top/albums", ItemType.album],
];

for (const [path, itemType] of topItems) {
  // By rank by default, the best first.
  const sorts = Object.keys(itemType.sorts) as [string, ...string[]];
  const topSchema = intervalPerSchemaNbOffset.extend(
    listOrder(sorts, "asc").shape,
  );

  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end, nb, offset, sort, order, search, genre } = validate(
      req.query,
      topSchema,
    );

    const result = await getBest(itemType, user, start, end, nb, offset, {
      sort,
      order,
      search,
      genre,
    });
    res.status(200).send(result);
  });
}

// The genres the lists of the period are narrowed to, the best first.
router.get("/top/genres", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const { genres } = await getGenres(user, start, end);
  res.status(200).send(genres.map(({ genre }) => genre));
});

const collaborativeSchema = intervalPerSchema.extend({
  otherIds: z.array(z.string()).min(1),
  mode: z.enum(CollaborativeMode),
});

function normalizeOtherIdsQuery(query: any) {
  if (query["otherIds[]"]) {
    query.otherIds = Array.isArray(query["otherIds[]"])
      ? query["otherIds[]"]
      : [query["otherIds[]"]];
    delete query["otherIds[]"];
  }
  return query;
}

router.get(
  "/collaborative/top/songs",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );
    const result = await getCollaborativeBestSongs(
      [user._id.toString(), ...otherIds.filter((e) => e.length > 0)],
      start,
      end,
      mode,
      50,
    );
    res.status(200).send(result);
  },
);

router.get(
  "/collaborative/top/albums",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );

    const result = await getCollaborativeBestAlbums(
      [user._id.toString(), ...otherIds],
      start,
      end,
      mode,
    );
    res.status(200).send(result);
  },
);

router.get(
  "/collaborative/top/artists",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );

    const result = await getCollaborativeBestArtists(
      [user._id.toString(), ...otherIds],
      start,
      end,
      mode,
    );
    res.status(200).send(result);
  },
);

const bestOfHourItems: [string, ItemType][] = [
  ["/top/hour-repartition/songs", ItemType.track],
  ["/top/hour-repartition/albums", ItemType.album],
  ["/top/hour-repartition/artists", ItemType.artist],
];

for (const [path, itemType] of bestOfHourItems) {
  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end } = validate(req.query, interval);

    const items = await getBestOfHour(itemType, user, start, end);
    res.status(200).send(items);
  });
}

router.get("/top/sessions", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getLongestListeningSession(
    user._id.toString(),
    start,
    end,
  );
  res.status(200).send(result);
});

// A list over a period, all its items counted, its limit first or all of
// them without a limit.
const countedList = interval.extend(listLimit);

// The genres of the period, the best first, the limit first or all of them,
// and how many there are.
router.get("/taste/genres", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getGenres(user, start, end, limit);
  res.status(200).send(result);
});

statsPerTimesplitRoute("/taste/release_years_per", getReleaseYearsPer);

// The listens of each step of the period and its main artists the most
// listened to, the step chosen by the length of the period.
router.get("/taste/artist_shares", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getArtistShares(user, start, end);
  res.status(200).send(result);
});

// A release year, and what its list holds
const releaseYearList = z.object({
  year: z.preprocess(toNumber, z.number().int()),
  type: z.enum(RELEASE_YEAR_LISTS),
});

// The songs that first came out in a year, or the albums released in it, the
// most listened to in the period, the limit first or all of them, and how
// many there are.
router.get(
  "/taste/release_years/:year/:type",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { year, type } = validate(req.params, releaseYearList);
    const { start, end, limit } = validate(req.query, countedList);

    const result = await getReleaseYearList(
      user,
      start,
      end,
      year,
      type,
      limit,
    );
    res.status(200).send(result);
  },
);

// The listens of each day of the period, its busiest day and its streaks.
router.get("/habits/days", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getListeningDays(user, start, end, new Date());
  res.status(200).send(result);
});

// The listens of each hour of each weekday of the period, against the usual
// week.
router.get("/habits/week", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getTypicalWeek(user, start, end, new Date());
  res.status(200).send(result);
});

// The songs and the artists of each part of the day the most listened to.
router.get("/habits/parts_of_day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getPartsOfDay(user, start, end);
  res.status(200).send(result);
});

// A part of the day, and what its list holds
const partList = z.object({
  part: z.enum(PARTS_OF_DAY.map(({ part }) => part)),
  type: z.enum(Object.keys(PART_LISTS) as (keyof typeof PART_LISTS)[]),
});

// The songs or the artists of a part of the day the most listened to, the
// limit first or all of them, and how many there are.
router.get(
  "/habits/parts_of_day/:part/:type",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { part, type } = validate(req.params, partList);
    const { start, end, limit } = validate(req.query, countedList);

    const result = await getPartOfDay(user, start, end, part, type, limit);
    res.status(200).send(result);
  },
);

// The listens of each step of the period, and the different songs and artists
// they went to.
statsPerTimesplitRoute("/habits/variety", getVariety);

// The songs that hooked or came back in the period, the strongest first.
router.get("/habits/hooks", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getHooksOfPeriod(user, start, end, new Date());
  res.status(200).send(result);
});

// The songs first heard in the period.
router.get("/discoveries/songs", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getNewSongs(user, start, end, limit);
  res.status(200).send(result);
});

// The artists first credited in the period.
router.get("/discoveries/artists", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getNewArtists(user, start, end, limit);
  res.status(200).send(result);
});

// The artists played again in the period after a long break.
router.get("/discoveries/returns", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getReturns(user, start, end, limit);
  res.status(200).send(result);
});

// The songs hooked in the period, each once.
router.get("/discoveries/hooked", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getHookedSongs(user, start, end, new Date(), limit);
  res.status(200).send(result);
});

// The artists dove into in the period, each once.
router.get("/discoveries/dives", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getDeepDives(user, start, end, new Date(), limit);
  res.status(200).send(result);
});

// The releases out in the period and listened in it.
router.get("/discoveries/releases", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getReleases(user, start, end, limit);
  res.status(200).send(result);
});

// The songs first heard in the period, out years before.
router.get("/discoveries/late", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getLateDiscoveries(user, start, end, limit);
  res.status(200).send(result);
});

// The listening of each step of the period, and that of the songs first heard
// in it.
statsPerTimesplitRoute("/discoveries/exploration", getExploration);

// The artists first credited in the period that lasted or faded.
router.get("/discoveries/lasting", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getLastingDiscoveries(
    user,
    start,
    end,
    new Date(),
    limit,
  );
  res.status(200).send(result);
});

// A list over the whole history, all its items counted, its limit first or
// all of them without a limit.
const wholeHistoryList = z.object(listLimit);
const journeyItems = z.object({ items: z.enum(JOURNEY_ITEMS) });

// The eras of the artists and of the genres over the whole history.
router.get("/journey/eras", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getEras(user, new Date());
  res.status(200).send(result);
});

// The songs or the artists once often played, and not for a while.
router.get("/journey/forgotten/:items", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { items } = validate(req.params, journeyItems);
  const { since, limit } = validate(
    req.query,
    wholeHistoryList.extend({ since: z.enum(QUIET_FOR).default("6m") }),
  );

  const result = await getForgottenFavorites(
    user,
    items,
    since,
    new Date(),
    limit,
  );
  res.status(200).send(result);
});

// The songs or the artists played in the most different months.
router.get(
  "/journey/always-there/:items",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { items } = validate(req.params, journeyItems);
    const { limit } = validate(req.query, wholeHistoryList);

    const result = await getAlwaysThere(user, items, new Date(), limit);
    res.status(200).send(result);
  },
);

// The artists whose releases were heard the soonest after they came out.
router.get("/journey/fastest", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { limit } = validate(req.query, wholeHistoryList);

  const result = await getFastestArtists(user, new Date(), limit);
  res.status(200).send(result);
});

// The strongest hooks of each year.
router.get("/journey/hooks", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getHooksPerYear(user, new Date());
  res.status(200).send(result);
});

// Today's date in the earlier years of the account.
router.get("/on-this-day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getOnThisDay(user, new Date());
  res.status(200).send(result);
});

const recapYear = z.preprocess(toNumber, z.number().int());

// A recap, the latest one open when no recap year is given, beside the recap
// years whose recap can be read.
router.get("/recap", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { year } = validate(
    req.query,
    z.object({ year: recapYear.optional() }),
  );

  const now = new Date();
  const years = openRecapYearsOf(user, now);
  const shown = year ?? years[0];
  if (shown === undefined) {
    res
      .status(200)
      .send({ years, underWay: recapYearUnderWay(user, now), recap: null });
    return;
  }
  const recap = await getRecap(user, shown, now);
  res.status(200).send({ years, ...recap });
});

// Counts a recap again, with the listens imported since.
router.post("/recap/:year/generate", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { year } = validate(req.params, z.object({ year: recapYear }));

  const now = new Date();
  const recap = await generateRecap(user, year, now);
  res.status(200).send({ years: openRecapYearsOf(user, now), ...recap });
});

router.get("/playlists", logged, withHttpClient, async (req, res) => {
  const { client, user } = req as LoggedRequest & SpotifyRequest;

  const playlists = await client.playlists();
  res
    .status(200)
    .send(playlists.filter((playlist) => playlist.owner.id === user.spotifyId));
});

const createPlaylistBase = z.object({
  playlistId: z.string().optional(),
  name: z.string().optional(),
  sortKey: z.string().default("count"),
});

const createPlaylistFromTop = z.object({
  type: z.literal("top"),
  interval,
  nb: z.number(),
});

const createPlaylistFromAffinity = z.object({
  type: z.literal("affinity"),
  interval,
  nb: z.number(),
  userIds: z.array(z.string()),
  mode: z.enum(CollaborativeMode),
});

const createPlaylistFromSpecific = z.object({
  type: z.literal("specific"),
  songIds: z.array(z.string()),
});

const createPlaylistFromArtistTop = z.object({
  type: z.literal("top-artist"),
  nb: z.number(),
  artistId: z.string(),
});

const createPlaylist = z.discriminatedUnion("type", [
  createPlaylistBase.extend(createPlaylistFromTop.shape),
  createPlaylistBase.extend(createPlaylistFromSpecific.shape),
  createPlaylistBase.extend(createPlaylistFromAffinity.shape),
  createPlaylistBase.extend(createPlaylistFromArtistTop.shape),
]);

class OnlyLocalFilesError extends MusicMetricsError {
  type = "MALFORMED" as const;
  code = "NO_SPOTIFY_TRACKS";
}

router.post("/playlist/create", logged, withHttpClient, async (req, res) => {
  const { client, user } = req as LoggedRequest & SpotifyRequest;
  const body = validate(req.body, createPlaylist);

  if (!body.playlistId && !body.name) {
    throw new MalformedError();
  }

  let playlistName = body.name;
  let spotifyIds: string[];
  if (body.type === "top") {
    const { interval: intervalData, nb } = body;
    const items = await getBest(
      ItemType.track,
      user,
      intervalData.start,
      intervalData.end,
      nb,
      0,
    );
    spotifyIds = items.map((item) => item.track.id);
    if (!playlistName) {
      playlistName = `Top songs • ${intervalToDisplay(
        user.settings.dateFormat,
        intervalData.start,
        intervalData.end,
      )}`;
    }
  } else if (body.type === "affinity") {
    await assertAffinityAllowed();
    if (!playlistName) {
      playlistName = `Music Metrics Playlist • ${DateFormatter.toDayMonthYear(user.settings.dateFormat, new Date())}`;
    }
    const affinity = await getCollaborativeBestSongs(
      body.userIds,
      body.interval.start,
      body.interval.end,
      body.mode,
      body.nb,
    );
    spotifyIds = affinity.map((item) => item.track.id);
  } else if (body.type === "top-artist") {
    const [artist] = await getArtists([body.artistId]);
    if (!artist) {
      throw new NotFoundError();
    }
    const mostListened = await getArtistSongs(user, artist.id, body.nb);
    spotifyIds = mostListened.items.map((item) => item.track.id);
    if (!playlistName) {
      playlistName = `My top of ${artist.name}`;
    }
  } else {
    if (!playlistName) {
      playlistName = `Music Metrics Playlist • ${DateFormatter.toDayMonthYear(user.settings.dateFormat, new Date())}`;
    }
    spotifyIds = uniq(body.songIds);
  }
  // Spotify cannot add a local file to a playlist, and would refuse the tracks
  // sent along.
  spotifyIds = spotifyIds.filter((id) => !isLocalId(id));
  if (spotifyIds.length === 0) {
    throw new OnlyLocalFilesError();
  }
  if (body.playlistId) {
    await client.addToPlaylist(body.playlistId, spotifyIds);
  } else {
    await client.createPlaylist(playlistName, spotifyIds);
  }
  res.status(204).end();
});
