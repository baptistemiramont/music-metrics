import { InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { LightSong } from "../schemas/types";
import { User } from "../schemas/user";
import { byCounts, ColumnSort, ItemType } from "./itemType";
import { direction, findNarrowing, ListOrder } from "./listOrder";
import {
  basicMatch,
  getGroupByDateProjection,
  getTrackSortType,
  identifiedMatch,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
  onFirstRow,
  ranked,
} from "./statsTools";

const byRank: ListOrder = { sort: "rank", order: "asc" };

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
