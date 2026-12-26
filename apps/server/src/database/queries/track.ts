import { Timesplit } from "@music-metrics/contract";

import { songWeeksOf } from "../../tools/hooks";
import {
  MAX_MERGE_CHAIN,
  primaryIdOf,
  StoredVersion,
} from "../../tools/versions";
import { InfosModel, TrackModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { StoredAlbum, StoredArtist, StoredListen } from "../schemas/types";
import { User } from "../schemas/user";
import { weekStartsOn } from "./days";
import {
  albumPlayedFrom,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  identified,
} from "./statsTools";
import { timelineOf } from "./timeline";
import { getItemListens, ItemListensPage } from "./user";

// A song, by its primary version, and the album of that version.
interface PrimaryVersion {
  id: string;
  album: string;
}

// The album of the primary version, set on each row for albumPlayedFrom.
const withPrimaryVersionAlbum = ({ album }: PrimaryVersion) => ({
  $set: { primaryVersionAlbum: { $literal: album } },
});

export const getTracks = (tracksId: string[]) =>
  TrackModel.find({ id: { $in: tracksId } });

// A merged version has no listens of its own: its song is found under the
// primary version.
export const searchTrack = (str: string) =>
  TrackModel.find({
    name: { $regex: new RegExp(str, "i") },
    mergedInto: { $exists: false },
    ...identified(),
  })
    .populate<{ full_album: StoredAlbum | null }>("full_album")
    .populate<{ full_artists: StoredArtist[] }>("full_artists");

export const getTrackListenedCount = (user: User, trackId: string) =>
  InfosModel.where({
    owner: user._id,
    id: trackId,
    ...notRemoved,
  }).countDocuments();

export const getTrackFirstAndLastListened = async (
  user: User,
  trackId: string,
) => {
  const res = await InfosModel.aggregate<{
    first: StoredListen;
    last: StoredListen;
  }>([
    { $match: { owner: user._id, id: trackId, ...notRemoved } },
    { $sort: { played_at: 1 } },
    {
      $group: {
        _id: null,
        first: { $first: "$$ROOT" },
        last: { $last: "$$ROOT" },
      },
    },
  ]);
  return res[0];
};

export const bestPeriodOfTrack = async (user: User, trackId: string) => {
  const res = await InfosModel.aggregate<{
    _id: { year: number; month: number };
    count: number;
    total: number;
  }>([
    { $match: { owner: user._id, id: trackId, ...notRemoved } },
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone, Timesplit.month),
        id: 1,
      },
    },
    {
      $group: { _id: null, items: { $push: "$$CURRENT" }, total: { $sum: 1 } },
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: getGroupingByTimeSplit(Timesplit.month, "items"),
        count: { $sum: 1 },
        total: { $last: "$total" },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 2 },
  ]);
  return res;
};

// The albums the listens of a song were played from, with its listens from
// each, the most listened first.
export const getListenedAlbumsOfTrack = (user: User, song: PrimaryVersion) =>
  InfosModel.aggregate<{ count: number; album: StoredAlbum }>([
    { $match: { owner: user._id, id: song.id, ...notRemoved } },
    { $group: { _id: "$albumId", count: { $sum: 1 } } },
    withPrimaryVersionAlbum(song),
    ...albumPlayedFrom("_id", "primaryVersionAlbum"),
    // A gone album and the album of the primary version are one
    {
      $group: {
        _id: "$album.id",
        album: { $first: "$album" },
        count: { $sum: "$count" },
      },
    },
    { $match: { _id: { $ne: null } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, count: 1, album: 1 } },
  ]);

// The latest listens of a song, each with the album it was played from.
export const getTrackRecentHistory = (user: User, song: PrimaryVersion) =>
  InfosModel.aggregate<StoredListen & { album: StoredAlbum }>([
    { $match: { owner: user._id, id: song.id, ...notRemoved } },
    { $sort: { played_at: -1 } },
    { $limit: 10 },
    withPrimaryVersionAlbum(song),
    ...albumPlayedFrom("albumId", "primaryVersionAlbum"),
    { $unset: "primaryVersionAlbum" },
  ]);

export const getTrackBySpotifyId = (id: string) => TrackModel.findOne({ id });

// The stored versions with these ids or ISRCs, and the versions they are
// merged into down to the end of each chain, for resolveVersions.
export const getStoredVersions = async (ids: string[], isrcs: string[]) => {
  const stored = await TrackModel.find(
    {
      $or: [
        { id: { $in: ids } },
        ...(isrcs.length > 0
          ? [{ isrc: { $in: isrcs }, mergedInto: { $exists: false } }]
          : []),
      ],
    },
    { _id: 0, id: 1, isrc: 1, mergedInto: 1 },
  ).lean<StoredVersion[]>();
  const byId = new Map(stored.map((version) => [version.id, version]));
  let toFollow = stored.flatMap((version) => version.mergedInto ?? []);
  for (let step = 0; step < MAX_MERGE_CHAIN && toFollow.length > 0; step += 1) {
    const next = await TrackModel.find(
      { id: { $in: toFollow.filter((id) => !byId.has(id)) } },
      { _id: 0, id: 1, isrc: 1, mergedInto: 1 },
    ).lean<StoredVersion[]>();
    for (const version of next) {
      byId.set(version.id, version);
    }
    toFollow = next.flatMap((version) => version.mergedInto ?? []);
  }
  return [...byId.values()];
};

// The primary version each of these stored versions counts under, the id
// itself for one not stored
export const getPrimaryIds = async (ids: string[]) => {
  const stored = await getStoredVersions(ids, []);
  const storedById = new Map(stored.map((version) => [version.id, version]));
  return new Map(
    ids.map((id) => {
      const version = storedById.get(id);
      return [id, version ? primaryIdOf(version, storedById) : id];
    }),
  );
};

// The listens of a song on its page: all of them but the removed ones,
// whatever album they were played from.
const listensOf = (user: User, songId: string) => ({
  $match: { owner: user._id, id: songId, ...notRemoved },
});

// A page of the listens of a song, as its page counts them
export const getSongListens = (
  user: User,
  songId: string,
  page: ItemListensPage,
) => getItemListens(user, listensOf(user, songId), page);

// How a song was listened to over its whole history, like the rest of its
// page: all its listens but the removed ones, whatever album they were played
// from, and its weeks with its hooks.
export const getSongTimeline = async (
  user: User,
  songId: string,
  now: Date,
) => {
  const timeline = await timelineOf(user, listensOf(user, songId), now);
  if (!timeline) {
    return null;
  }
  const { days, ...counts } = timeline;
  return {
    ...counts,
    weeks: songWeeksOf(days, counts.today, weekStartsOn(user)),
  };
};
