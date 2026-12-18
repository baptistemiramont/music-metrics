import { Timesplit } from "../../tools/types";
import {
  MAX_MERGE_CHAIN,
  primaryIdOf,
  StoredVersion,
} from "../../tools/versions";
import { InfosModel, TrackModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { User } from "../schemas/user";
import {
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  identified,
} from "./statsTools";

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
    .populate("full_album")
    .populate("full_artists");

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
  const res = await InfosModel.aggregate([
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
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, id: trackId, ...notRemoved } },
    {
      $project: { ...getGroupByDateProjection(user.settings.timezone), id: 1 },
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

export const getTrackRecentHistory = async (user: User, trackId: string) =>
  InfosModel.find()
    .where({ owner: user._id, id: trackId, ...notRemoved })
    .limit(10)
    .sort({ played_at: -1 });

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

export const checkBlacklistConsistency = () =>
  InfosModel.updateMany(
    { blacklistedBy: { $size: 0 } },
    { $unset: { blacklistedBy: 1 } },
  );

export const unblacklistByArtist = async (userId: string, artistId: string) => {
  const tracks = await TrackModel.find({ "artists.0": artistId });
  const trackIds = tracks.map((t) => t.id);
  await InfosModel.updateMany(
    {
      owner: userId,
      id: { $in: trackIds },
      blacklistedBy: { $elemMatch: { $eq: "artist" } },
    },
    { $pull: { blacklistedBy: "artist" } },
  );
  await InfosModel.updateMany(
    { owner: userId, blacklistedBy: { $size: 0 } },
    { $unset: { blacklistedBy: 1 } },
  );
};

export const blacklistByArtist = async (userId: string, artistId: string) => {
  const tracks = await TrackModel.find({ "artists.0": artistId });
  const trackIds = tracks.map((t) => t.id);
  return InfosModel.updateMany(
    { owner: userId, id: { $in: trackIds } },
    { $addToSet: { blacklistedBy: "artist" } },
  );
};
