import { PipelineStage } from "mongoose";

import { findDives, listeningOf } from "../../tools/deepDives";
import { ArtistModel, InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { FirstLastListen, StoredAlbum, TrackWithAlbum } from "../schemas/types";
import { User } from "../schemas/user";
import { statsTimezone, weekStartsOn } from "./days";
import {
  ArtistMonth,
  artistErasOf,
  artistMonthsOf,
  notBlacklisted,
} from "./eras";
import { identified } from "./statsTools";
import { Plays, playsPerDay, timelineOf, toDays } from "./timeline";
import { getItemListens, ItemListensPage } from "./user";

export const getArtists = (artistIds: string[]) =>
  ArtistModel.find({ id: { $in: artistIds } });

export const searchArtist = (str: string) =>
  ArtistModel.find({ name: { $regex: new RegExp(str, "i") }, ...identified() });

// The listens of an artist on their page: every one they are credited on, main
// or featured, whatever the blacklist, but the ones the account removed.
const listensOf = (user: User, artistId: string) => ({
  $match: { owner: user._id, artistIds: artistId, ...notRemoved },
});

// A page of the listens of an artist, as their page counts them
export const getArtistListens = (
  user: User,
  artistId: string,
  page: ItemListensPage,
) => getItemListens(user, listensOf(user, artistId), page);

export const getFirstAndLastListened = async (user: User, artistId: string) => {
  const res = await InfosModel.aggregate<FirstLastListen<TrackWithAlbum>>([
    listensOf(user, artistId),
    { $sort: { played_at: 1 } },
    // A listen whose track is missing is neither the first nor the last.
    {
      $lookup: {
        from: "tracks",
        localField: "id",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
    {
      $group: {
        _id: null,
        first: { $first: "$$ROOT" },
        last: { $last: "$$ROOT" },
      },
    },
    ...["first", "last"]
      .map((e) => [
        {
          $lookup: {
            from: "albums",
            localField: `${e}.track.album`,
            foreignField: "id",
            as: `${e}.track.album`,
          },
        },
        { $unwind: `$${e}.track.album` },
      ])
      .flat(1),
  ]);
  return res[0];
};

// A song or an album of an artist, and its listens
type ArtistItem<Item> = Item & { _id: string; listens: number };

// The songs or the albums of an artist, its listens grouped by the version
// played or by the album it was played from, ranked by their listens, then by
// their id among those with as many, so that the first listed are the first
// of all. All of them counted, the limit first or all of them, each with its
// details.
const itemsOfArtist = async <Item>(
  user: User,
  artistId: string,
  field: "$id" | "$albumId",
  limit: number | undefined,
  details: PipelineStage.FacetPipelineStage[],
) => {
  const [listed] = await InfosModel.aggregate<{
    count: { count: number }[];
    items: ArtistItem<Item>[];
  }>([
    listensOf(user, artistId),
    { $group: { _id: field, listens: { $sum: 1 } } },
    { $sort: { listens: -1, _id: 1 } },
    {
      $facet: {
        count: [{ $count: "count" }],
        items: [
          ...(limit === undefined ? [] : [{ $limit: limit }]),
          ...details,
        ],
      },
    },
  ]);
  return { count: listed?.count[0]?.count ?? 0, items: listed?.items ?? [] };
};

// The songs of an artist, as main or featured artist, each with its album
export const getArtistSongs = (user: User, artistId: string, limit?: number) =>
  itemsOfArtist<{ track: TrackWithAlbum }>(user, artistId, "$id", limit, [
    {
      $lookup: {
        from: "tracks",
        localField: "_id",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
    {
      $lookup: {
        from: "albums",
        localField: "track.album",
        foreignField: "id",
        as: "track.album",
      },
    },
    { $unwind: "$track.album" },
  ]);

export const getTotalListeningOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate<{
    _id: number;
    count: number;
    featured: number;
    differents: number;
  }>([
    listensOf(user, artistId),
    {
      $group: {
        _id: 1,
        count: { $sum: 1 },
        featured: {
          $sum: { $cond: [{ $ne: ["$primaryArtistId", artistId] }, 1, 0] },
        },
        differents: { $addToSet: "$id" },
      },
    },
    { $set: { differents: { $size: "$differents" } } },
  ]);
  return res[0];
};

// The albums the songs of an artist were played from, which a merged version
// keeps
export const getArtistAlbums = (user: User, artistId: string, limit?: number) =>
  itemsOfArtist<{ album: StoredAlbum }>(user, artistId, "$albumId", limit, [
    {
      $lookup: {
        from: "albums",
        localField: "_id",
        foreignField: "id",
        as: "album",
      },
    },
    { $unwind: "$album" },
  ]);

// The eras of the artist, among those of all the artists
const erasOfArtist = (user: User, artistId: string, months: ArtistMonth[]) =>
  artistErasOf(user, months)
    .filter((era) => era.key === artistId)
    .map(({ from, to, plays, total }) => ({ from, to, plays, total }));

// How the artist was listened to over its whole history, like the rest of
// its page: its listens with blacklisted ones, set against all the listening
// of the same whole months. Then its eras, counted for each credited artist,
// and its weeks with their deep dives, against all the listening without the
// blacklisted listens.
export const getArtistTimeline = async (
  user: User,
  artistId: string,
  now: Date,
) => {
  const timezone = statsTimezone(user);
  // All the listening in plain aggregations: the single result of a $facet
  // is capped at 16 MB, which years of artists per month can outgrow
  const [timeline, allMonths, allDays] = await Promise.all([
    timelineOf(user, listensOf(user, artistId), now),
    artistMonthsOf(user, timezone),
    InfosModel.aggregate<Plays<string>[number]>([
      notBlacklisted(user),
      playsPerDay(timezone),
    ]),
  ]);
  if (!timeline) {
    return null;
  }
  const { days, ...counts } = timeline;
  return {
    ...counts,
    eras: erasOfArtist(user, artistId, allMonths),
    weeks: findDives(
      days,
      listeningOf(toDays(allDays), counts.today),
      counts.today,
      weekStartsOn(user),
    ),
  };
};
