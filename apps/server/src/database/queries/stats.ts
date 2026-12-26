import { Step, Timesplit } from "@music-metrics/contract";
import { PipelineStage, Types } from "mongoose";

import { UNIDENTIFIED_LOCAL_ID } from "../../tools/localFiles";
import { InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import {
  LightSong,
  StoredArtist,
  StoredListen,
  StoredTrack,
  TrackWithAlbum,
} from "../schemas/types";
import { User } from "../schemas/user";
import { direction, findNarrowing, ListOrder } from "./listOrder";
import { SearchHits } from "./searchHits";
import {
  basicMatch,
  folded,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  getTrackSortType,
  getTrackSumType,
  identifiedMatch,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
  onFirstRow,
  perCreditedArtist,
  ranked,
  rankedCreditedArtists,
  sortByTimeSplit,
  unrankedArtists,
  yearOf,
} from "./statsTools";

// The order of the items of a top by a column: the stages that give each
// item the key it is sorted by, when its counts do not hold it, and the sort
// by that key one way or the other, the items tied left at their rank.
interface ColumnSort {
  stages?: PipelineStage.FacetPipelineStage[];
  by: (order: 1 | -1) => Record<string, 1 | -1>;
}

const byCounts = {
  rank: { by: (order) => ({ rank: order }) },
  count: { by: (order) => ({ count: order, rank: 1 }) },
  total: { by: (order) => ({ duration_ms: order, rank: 1 }) },
} satisfies Record<string, ColumnSort>;

// The document this field of the item names, as "sortedBy", with the field
// the item is sorted by.
const sortedBy = (
  from: string,
  localField: string,
  field: string,
): PipelineStage.FacetPipelineStage => ({
  $lookup: {
    from,
    localField,
    foreignField: "id",
    as: "sortedBy",
    pipeline: [{ $project: { [field]: 1 } }],
  },
});

// By a field of the document this field of the item names: its name, folded
// to sort it whatever its case and accents, or its value as it is.
const byNamed = (
  from: string,
  localField: string,
  field = "name",
  key: (value: unknown) => unknown = folded,
): ColumnSort => ({
  stages: [
    sortedBy(from, localField, field),
    { $set: { sortKey: key({ $first: `$sortedBy.${field}` }) } },
    { $unset: "sortedBy" },
  ],
  by: (order) => ({ sortKey: order, rank: 1 }),
});

export type ItemType = {
  field: string;
  collection: string;
  // The stages that turn the listens into rows to count: none, but one row per
  // credited artist for the artists.
  rows: readonly PipelineStage[];
  // The field of the artist named beside an item of a ranking.
  artistField: string;
  // The items that rank nowhere for the account.
  unranked: (user: User) => string[];
  // The columns a top of these items is sorted by.
  sorts: Record<string, ColumnSort>;
  // The items of a top that a search keeps, by what it hits.
  searched: (hits: SearchHits) => PipelineStage.Match;
  // The field of a row that holds the artist whose genres it is of: the artist
  // it names, or the artist it is.
  genreArtistField: string;
};

const unidentified = () => [UNIDENTIFIED_LOCAL_ID];

export const ItemType = {
  track: {
    field: "$id",
    collection: "tracks",
    rows: [],
    artistField: "$primaryArtistId",
    unranked: unidentified,
    // The album of a song is the one its row names: the listened album of its
    // first listen.
    sorts: {
      ...byCounts,
      name: byNamed("tracks", "_id"),
      album: byNamed("albums", "albumId"),
      duration: byNamed("tracks", "_id", "duration_ms", (value) => value),
    },
    searched: ({ songs, albums }) => ({
      $match: { $or: [{ _id: { $in: songs } }, { albumId: { $in: albums } }] },
    }),
    genreArtistField: "artistId",
  },
  album: {
    field: "$albumId",
    collection: "albums",
    rows: [],
    artistField: "$primaryArtistId",
    unranked: unidentified,
    sorts: { ...byCounts, name: byNamed("albums", "_id") },
    // By their name, or by an artist: one of their own or the one their row
    // names.
    searched: ({ albums, albumsOfArtists, artists }) => ({
      $match: {
        $or: [
          { _id: { $in: [...albums, ...albumsOfArtists] } },
          { artistId: { $in: artists } },
        ],
      },
    }),
    genreArtistField: "artistId",
  },
  artist: {
    field: "$artistIds",
    collection: "artists",
    rows: perCreditedArtist,
    artistField: "$artistIds",
    unranked: unrankedArtists,
    sorts: {
      ...byCounts,
      name: byNamed("artists", "_id"),
      // By their genres as their row lists them, the artists without one
      // last, whichever way the others go.
      genres: {
        stages: [
          sortedBy("artists", "_id", "genres"),
          {
            $set: {
              sortGenres: { $ifNull: [{ $first: "$sortedBy.genres" }, []] },
            },
          },
          {
            $set: {
              sortKey: folded({
                $reduce: {
                  input: "$sortGenres",
                  initialValue: "",
                  in: {
                    $concat: [
                      "$$value",
                      { $cond: [{ $eq: ["$$value", ""] }, "", ", "] },
                      "$$this",
                    ],
                  },
                },
              }),
              sortLast: { $eq: [{ $size: "$sortGenres" }, 0] },
            },
          },
          { $unset: ["sortedBy", "sortGenres"] },
        ],
        by: (order) => ({ sortLast: 1, sortKey: order, rank: 1 }),
      },
    },
    searched: ({ artists, artistsOfGenres }) => ({
      $match: { _id: { $in: [...artists, ...artistsOfGenres] } },
    }),
    genreArtistField: "_id",
  },
} as const satisfies Record<string, ItemType>;

const byRank: ListOrder = { sort: "rank", order: "asc" };

// The counts of the items of a slice of the period, in their order
interface StepCounts extends Step {
  counts: number[];
}

// How the top of each slice of the period gives its items.
interface TimesplitTop {
  // The field of a slice that holds its items.
  itemsField: string;
  // What each row of an item adds to its count.
  count: number | string;
  // The stages that complete an item.
  details: PipelineStage[];
}

// The items listened to most in each slice of the period, as many as the
// account asks for, each with its count.
const getTopPerTimesplit = <Top>(
  itemType: ItemType,
  { itemsField, count, details }: TimesplitTop,
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) =>
  InfosModel.aggregate<Top & StepCounts>([
    ...basicMatch(user._id, start, end),
    ...itemType.rows,
    {
      $match: { [itemType.field.slice(1)]: { $nin: itemType.unranked(user) } },
    },
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        item: itemType.field,
        durationMs: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), item: "$item" },
        count: { $sum: count },
      },
    },
    { $sort: { count: -1, "_id.item": 1 } },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        items: { $push: "$_id.item" },
        counts: { $push: "$count" },
      },
    },
    {
      $project: {
        _id: 1,
        items: { $slice: ["$items", user.settings.nbElements] },
        counts: { $slice: ["$counts", user.settings.nbElements] },
      },
    },
    { $unwind: { path: "$items", includeArrayIndex: "rank" } },
    {
      $lookup: {
        from: itemType.collection,
        localField: "items",
        foreignField: "id",
        as: "item",
      },
    },
    { $unwind: "$item" },
    ...details,
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        [itemsField]: { $push: "$item" },
        counts: { $push: { $arrayElemAt: ["$counts", "$rank"] } },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

export const getMostListenedSongs = (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.hour,
) =>
  getTopPerTimesplit<{ tracks: TrackWithAlbum[] }>(
    ItemType.track,
    {
      itemsField: "tracks",
      // A song counts its listens, whatever the metric of the account.
      count: 1,
      details: [
        {
          $lookup: {
            from: "albums",
            localField: "item.album",
            foreignField: "id",
            as: "item.album",
          },
        },
        { $unwind: "$item.album" },
      ],
    },
    user,
    start,
    end,
    timeSplit,
  );

export const getMostListenedArtist = (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.hour,
) =>
  getTopPerTimesplit<{ artists: StoredArtist[] }>(
    ItemType.artist,
    {
      itemsField: "artists",
      count: getTrackSumType(user, "$durationMs"),
      details: [],
    },
    user,
    start,
    end,
    timeSplit,
  );

export const getSongsPer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<
    Step & { count: number; differents: number }
  >([
    ...basicMatch(user._id, start, end),
    {
      $project: { ...getGroupByDateProjection(user.settings.timezone), id: 1 },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        count: { $sum: 1 },
        differents: { $addToSet: "$id" },
      },
    },
    { $unwind: "$differents" },
    {
      $group: {
        _id: "$_id",
        count: { $first: "$count" },
        differents: { $sum: 1 },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const getTimePer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<Step & { count: number }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        count: { $sum: "$durationMs" },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const albumDateRatio = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  // infos already carries `albumId`, so the per-play `tracks` lookup is
  // unnecessary. Group by (timeBucket, albumId) first to collapse repeat
  // plays into a single row, then look the album up once per unique row.
  const res = await InfosModel.aggregate<
    Step & { count: number; totalYear: number }
  >([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        albumId: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), albumId: "$albumId" },
        plays: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "albums",
        localField: "_id.albumId",
        foreignField: "id",
        as: "album",
      },
    },
    { $unwind: "$album" },
    // The albums of local files have no release date, and Spotify dates some
    // 0000: their listens stay out of the average.
    { $set: { releasedIn: yearOf("$album.release_date") } },
    { $match: { releasedIn: { $ne: null } } },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        totalYear: { $sum: { $multiply: ["$plays", "$releasedIn"] } },
        count: { $sum: "$plays" },
      },
    },
    {
      $project: {
        _id: 1,
        totalYear: { $divide: ["$totalYear", "$count"] },
        count: 1,
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

  return res;
};

export const featRatio = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) => {
  // infos already carries `artistIds`, so the per-play `tracks` lookup is
  // unnecessary — compute the artist count from the denormalized field.
  const res = await InfosModel.aggregate<
    Step &
      Record<1 | 2 | 3 | 4 | 5 | "count" | "totalPeople" | "average", number>
  >([
    ...basicMatch(user._id, start, end),
    identifiedMatch("primaryArtistId"),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        artistsSize: { $size: { $ifNull: ["$artistIds", []] } },
      },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        1: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 1] }, then: 1, else: 0 },
          },
        },
        2: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 2] }, then: 1, else: 0 },
          },
        },
        3: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 3] }, then: 1, else: 0 },
          },
        },
        4: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 4] }, then: 1, else: 0 },
          },
        },
        5: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 5] }, then: 1, else: 0 },
          },
        },
        totalPeople: { $sum: "$artistsSize" },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 1,
        1: 1,
        2: 1,
        3: 1,
        4: 1,
        5: 1,
        count: 1,
        totalPeople: 1,
        average: { $divide: ["$totalPeople", "$count"] },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const differentArtistsPer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<
    StepCounts & { artists: StoredArtist[]; differents: number }
  >([
    ...basicMatch(user._id, start, end),
    ...rankedCreditedArtists(user),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        artistIds: 1,
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), artistId: "$artistIds" },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1, "_id.artistId": 1 } },
    {
      $lookup: {
        from: "artists",
        localField: "_id.artistId",
        foreignField: "id",
        as: "artist",
      },
    },
    { $unwind: "$artist" },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        artists: { $push: "$artist" },
        differents: { $sum: 1 },
        counts: { $push: "$count" },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

  return res;
};

export const getDayRepartition = async (user: User, start: Date, end: Date) => {
  const res = await InfosModel.aggregate<{ _id: number; count: number }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: "$hour",
        count: { $sum: getTrackSumType(user, "$durationMs") },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return res;
};

// An item of a top, with what it is ranked by and the song, the album and the
// artist its row names
interface BestItem extends LightSong {
  _id: string;
  duration_ms: number;
  count: number;
  trackId: string;
  albumId: string;
  artistId: string;
  trackIds: string[];
  listens: number;
  listened_ms: number;
  differents: number;
  rank: number;
  total_duration_ms: number;
  total_count: number;
  first_count: number;
  first_duration_ms: number;
}

// The items of a top, each with its rank among all of them, sorted by a
// column and narrowed to the ones searched for and to a genre, from the
// offset on. Each carries the listens and the time of the number one of the
// whole top, the item ranked first, that its bar is compared with.
export const getBest = async (
  itemType: ItemType,
  user: User,
  start: Date,
  end: Date,
  nb: number,
  offset: number,
  { sort, order, search, genre }: ListOrder = byRank,
) => {
  const column: ColumnSort = itemType.sorts[sort] ?? byCounts.rank;
  const [hits, genreArtists] = await findNarrowing({ search, genre });
  const rankedOn = getTrackSortType(user);
  const rankable = { $match: { _id: { $nin: itemType.unranked(user) } } };

  return InfosModel.aggregate<BestItem>([
    ...basicMatch(user._id, start, end),
    ...itemType.rows,
    {
      $group: {
        _id: itemType.field,
        duration_ms: { $sum: "$durationMs" },
        count: { $sum: 1 },
        trackId: { $first: "$id" },
        albumId: { $first: "$albumId" },
        artistId: { $first: itemType.artistField },
        trackIds: { $addToSet: "$id" },
        listens: { $sum: onFirstRow(1) },
        listened_ms: { $sum: onFirstRow("$durationMs") },
      },
    },
    { $addFields: { differents: { $size: "$trackIds" } } },
    {
      $facet: {
        infos: [
          rankable,
          ...ranked(rankedOn),
          ...(hits ? [itemType.searched(hits)] : []),
          ...(genreArtists
            ? [
                {
                  $match: {
                    [itemType.genreArtistField]: { $in: genreArtists },
                  },
                },
              ]
            : []),
          ...(column.stages ?? []),
          { $sort: column.by(direction(order)) },
          { $skip: offset },
          { $limit: nb },
          ...(column.stages ? [{ $unset: ["sortKey", "sortLast"] }] : []),
        ],
        // The listens the items take their share of, each counted once.
        computations: [
          {
            $group: {
              _id: null,
              total_duration_ms: { $sum: "$listened_ms" },
              total_count: { $sum: "$listens" },
            },
          },
        ],
        // The number one, the item ranked first
        first: [
          rankable,
          ...ranked(rankedOn),
          { $match: { rank: 1 } },
          {
            $project: {
              _id: 0,
              first_count: "$count",
              first_duration_ms: "$duration_ms",
            },
          },
        ],
      },
    },
    { $unwind: "$infos" },
    { $unwind: "$computations" },
    { $unwind: "$first" },
    {
      $project: {
        _id: "$infos._id",
        result: { $mergeObjects: ["$infos", "$computations", "$first"] },
      },
    },
    {
      $replaceRoot: {
        newRoot: { $mergeObjects: ["$result", { _id: "$_id" }] },
      },
    },
    { $lookup: lightTrackLookupPipeline("trackId") },
    { $unwind: "$track" },
    { $lookup: lightAlbumLookupPipeline("albumId") },
    { $unwind: "$album" },
    { $lookup: lightArtistLookupPipeline("artistId", false) },
    { $unwind: "$artist" },
  ]);
};

interface HourItems {
  _id: number;
  hour: number;
  total: number;
  items: { itemId: string; total: number }[];
}

export const getBestOfHour = async <Item extends { id: string }>(
  itemType: ItemType,
  user: User,
  start: Date,
  end: Date,
) => {
  const bestOfHour = await InfosModel.aggregate<
    HourItems & { full_items: Item[] }
  >([
    ...basicMatch(user._id, start, end),
    ...itemType.rows,
    {
      $group: {
        _id: {
          hour: getGroupByDateProjection(user.settings.timezone).hour,
          itemId: itemType.field,
        },
        total: { $sum: 1 },
        listens: { $sum: onFirstRow(1) },
      },
    },
    // By id when they tie, or their order would change from a call to another
    { $sort: { total: -1, "_id.itemId": 1 } },
    {
      $group: {
        _id: "$_id.hour",
        items: { $push: { itemId: "$_id.itemId", total: "$total" } },
        total: { $sum: "$listens" },
      },
    },
    {
      $project: {
        hour: "$_id",
        total: "$total",
        items: {
          $slice: [
            {
              $filter: {
                input: "$items",
                cond: {
                  $not: [{ $in: ["$$this.itemId", itemType.unranked(user)] }],
                },
              },
            },
            20,
          ],
        },
      },
    },
    {
      $lookup: {
        from: itemType.collection,
        localField: "items.itemId",
        foreignField: "id",
        as: "full_items",
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return bestOfHour.map((hour) => ({
    ...hour,
    full_items: Object.fromEntries(
      hour.full_items.map((item) => [item.id, item]),
    ),
  }));
};

interface Session {
  _id: Types.ObjectId;
  sessionLength: number;
  distanceToLast: { distance: { subtract: number; info: StoredListen }[] };
  full_tracks: StoredTrack[];
}

export const getLongestListeningSession = async (
  userId: string,
  start: Date,
  end: Date,
) => {
  const sessionBreakThreshold = 10 * 60 * 1000;

  // Sessionize by gap-detection: pull each row's previous played_at/durationMs
  // via $shift, flag rows whose gap exceeds the threshold as session starts,
  // then cumulative-sum the flags to assign a session id. This replaces an
  // earlier $reduce + $concatArrays implementation that was O(N²) in the
  // number of plays.
  const longestSessions = await InfosModel.aggregate<Session>([
    ...basicMatch(userId, start, end),
    { $sort: { played_at: 1 } },
    {
      $setWindowFields: {
        partitionBy: "$owner",
        sortBy: { played_at: 1 },
        output: {
          _prevPlayedAt: { $shift: { output: "$played_at", by: -1 } },
          _prevDurationMs: { $shift: { output: "$durationMs", by: -1 } },
        },
      },
    },
    {
      $addFields: {
        subtract: {
          $cond: [
            { $ifNull: ["$_prevPlayedAt", false] },
            {
              $subtract: [
                "$played_at",
                { $add: ["$_prevPlayedAt", "$_prevDurationMs"] },
              ],
            },
            sessionBreakThreshold + 1,
          ],
        },
      },
    },
    {
      $setWindowFields: {
        partitionBy: "$owner",
        sortBy: { played_at: 1 },
        output: {
          _sessionId: {
            $sum: {
              $cond: [{ $gt: ["$subtract", sessionBreakThreshold] }, 1, 0],
            },
            window: { documents: ["unbounded", "current"] },
          },
        },
      },
    },
    {
      $group: {
        _id: { owner: "$owner", sessionId: "$_sessionId" },
        distance: {
          $push: {
            subtract: "$subtract",
            info: {
              _id: "$_id",
              owner: "$owner",
              id: "$id",
              albumId: "$albumId",
              primaryArtistId: "$primaryArtistId",
              artistIds: "$artistIds",
              durationMs: "$durationMs",
              played_at: "$played_at",
              blacklistedBy: "$blacklistedBy",
            },
          },
        },
        firstPlayedAt: { $min: "$played_at" },
        lastPlayedAt: { $max: "$played_at" },
      },
    },
    {
      $addFields: {
        sessionLength: { $subtract: ["$lastPlayedAt", "$firstPlayedAt"] },
      },
    },
    { $sort: { sessionLength: -1 } },
    { $limit: 5 },
    {
      $project: {
        _id: "$_id.owner",
        sessionLength: 1,
        distanceToLast: { distance: "$distance" },
      },
    },
    {
      $lookup: {
        from: "tracks",
        localField: "distanceToLast.distance.info.id",
        foreignField: "id",
        as: "full_tracks",
      },
    },
  ]);

  return longestSessions.map((session) => ({
    ...session,
    full_tracks: Object.fromEntries(
      session.full_tracks.map((track) => [track.id, track]),
    ),
  }));
};

// The items sent around a ranked one, itself among them.
const RANK_WINDOW = 3;

interface Rank {
  index: number;
  windowStart: number;
  results: { id: string; count: number }[];
}

export const getRankOf = async (
  itemType: ItemType,
  user: User,
  itemId: string,
) => {
  const res = await InfosModel.aggregate<Rank>([
    { $match: { owner: user._id, ...notRemoved } },
    ...itemType.rows,
    identifiedMatch(itemType.field.slice(1)),
    { $group: { _id: itemType.field, count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $group: { _id: 1, array: { $push: { id: "$_id", count: "$count" } } } },
    { $project: { index: { $indexOfArray: ["$array.id", itemId] }, array: 1 } },
    // The items around the ranked one, within the ranking: the first comes
    // with the 2 below it, the last with the 2 above it. windowStart is the
    // index of the first of them.
    {
      $addFields: {
        windowStart: {
          $max: [
            {
              $min: [
                { $subtract: ["$index", 1] },
                { $subtract: [{ $size: "$array" }, RANK_WINDOW] },
              ],
            },
            0,
          ],
        },
      },
    },
    {
      $project: {
        _id: 0,
        index: 1,
        windowStart: 1,
        results: { $slice: ["$array", "$windowStart", RANK_WINDOW] },
      },
    },
  ]);
  // No ranking without a listen: the item is nowhere in it, as one never
  // listened to
  return res[0] ?? { index: -1, windowStart: 0, results: [] };
};
