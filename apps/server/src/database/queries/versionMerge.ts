import { Types } from "mongoose";

import { WaitReason } from "../../tools/apis/heldBack";
import { LOCAL_ID } from "../../tools/localFiles";
import { logger } from "../../tools/logger";
import { approvedGroups, MergeGroup, planMerge } from "../../tools/mergePlan";
import { chunk } from "../../tools/arrays";
import { MAX_MERGE_CHAIN } from "../../tools/versions";
import {
  AlbumModel,
  ArtistModel,
  InfosModel,
  IsrcLookupModel,
  TrackModel,
  VersionMergeJobModel,
} from "../Models";
import {
  VersionMergeJob,
  VersionMergeStoppedReason,
} from "../schemas/versionMerge";

const UPDATE_BATCH_SIZE = 1000;

// Versions stored without an ISRC that Spotify could tell. Local files are not
// on Spotify.
const withoutIsrc = {
  mergedInto: { $exists: false },
  isrc: { $exists: false },
  id: { $not: LOCAL_ID },
  // Its details bring its ISRC
  detailsAwaited: { $exists: false },
};

const toLookUpPipeline = () => [
  { $match: withoutIsrc },
  {
    $lookup: {
      from: IsrcLookupModel.collection.name,
      localField: "id",
      foreignField: "versionId",
      as: "lookup",
    },
  },
  { $match: { lookup: { $size: 0 } } },
];

export const getVersionIdsToLookUp = async (limit: number) => {
  const tracks = await TrackModel.aggregate<{ id: string }>([
    ...toLookUpPipeline(),
    { $limit: limit },
    { $project: { _id: 0, id: 1 } },
  ]);
  return tracks.map((track) => track.id);
};

export const storeIsrcLookups = (
  lookups: { versionId: string; isrc: string | null }[],
) =>
  IsrcLookupModel.bulkWrite(
    lookups.map(({ versionId, isrc }) => ({
      updateOne: {
        filter: { versionId },
        update: { $set: { isrc, fetchedAt: new Date() } },
        upsert: true,
      },
    })),
    { ordered: false },
  );

export const getLookupProgress = async () => {
  const [[remaining], found, none] = await Promise.all([
    TrackModel.aggregate<{ count: number }>([
      ...toLookUpPipeline(),
      { $count: "count" },
    ]),
    IsrcLookupModel.countDocuments({ isrc: { $ne: null } }),
    IsrcLookupModel.countDocuments({ isrc: null }),
  ]);
  return { found, none, remaining: remaining?.count ?? 0 };
};

// The job is a single document under this unique key, so two admins starting
// at once still share one
const JOB = { key: "job" as const };

export const getVersionMergeJob = () => VersionMergeJobModel.findOne(JOB);

export const startLookups = (userId: Types.ObjectId) =>
  VersionMergeJobModel.updateOne(
    JOB,
    { $set: { startedBy: userId }, $unset: { stoppedReason: 1 } },
    { upsert: true },
  );

// Keeps a reason it stopped for already, which the admin needs to see
export const pauseLookups = () =>
  VersionMergeJobModel.updateOne(
    { ...JOB, stoppedReason: { $exists: false } },
    { $set: { stoppedReason: "paused" } },
  );

const updateVersionMergeJob = (update: object) =>
  VersionMergeJobModel.updateOne(JOB, update);

export const stopLookups = (reason: VersionMergeStoppedReason) =>
  updateVersionMergeJob({ $set: { stoppedReason: reason } });

// Kept in the job, so that a restart still waits for the quota, or for the
// request budget
export const waitLookups = (until: Date, reason: WaitReason) =>
  updateVersionMergeJob({ $set: { quotaUntil: until, waitReason: reason } });

export const endLookupsWait = () =>
  updateVersionMergeJob({ $unset: { quotaUntil: 1, waitReason: 1 } });

// A merge cut short by a restart is not running anymore. Merging again plans
// from the current data, so it finishes the merge.
export const resetMergeAtStart = () =>
  updateVersionMergeJob({ $set: { merging: false } });

// One merge at a time: a second request finds the flag set. A missing job is
// created as not started, for a merge of versions the polling found before
// any lookup.
export const claimMerge = async (userId: Types.ObjectId) => {
  try {
    return await VersionMergeJobModel.findOneAndUpdate(
      { ...JOB, merging: { $ne: true } },
      {
        $set: { merging: true },
        $setOnInsert: { startedBy: userId, stoppedReason: "not-started" },
      },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    // The upsert meets the existing job while another merge runs
    if ((error as { code?: number }).code === 11000) {
      return null;
    }
    throw error;
  }
};

export const releaseMerge = (lastMerge?: VersionMergeJob["lastMerge"]) =>
  updateVersionMergeJob({
    $set: { merging: false, ...(lastMerge ? { lastMerge } : {}) },
  });

const getListenCounts = async (ids: string[]) => {
  const listensById = new Map<string, number>();
  for (const batch of chunk(ids, UPDATE_BATCH_SIZE)) {
    const counts = await InfosModel.aggregate<{ _id: string; count: number }>([
      { $match: { id: { $in: batch } } },
      { $group: { _id: "$id", count: { $sum: 1 } } },
    ]);
    for (const { _id, count } of counts) {
      listensById.set(_id, count);
    }
  }
  return listensById;
};

const createdAtMs = (id: unknown) =>
  id instanceof Types.ObjectId
    ? id.getTimestamp().getTime()
    : Number.POSITIVE_INFINITY;

// Stored ISRCs are unique, so the songs with several versions all come from
// the lookups: versions whose looked up ISRC another one shares, looked up or
// stored.
const computePlan = async () => {
  const lookups = await IsrcLookupModel.find({ isrc: { $ne: null } }).lean();
  const stillWithoutIsrc = new Set(
    await TrackModel.distinct("id", {
      ...withoutIsrc,
      id: { $in: lookups.map((lookup) => lookup.versionId) },
    }),
  );
  const isrcById = new Map(
    lookups
      .filter((lookup) => stillWithoutIsrc.has(lookup.versionId))
      .map((lookup) => [lookup.versionId, lookup.isrc!]),
  );

  const storedSharingIsrc = await TrackModel.find(
    {
      isrc: { $in: [...new Set(isrcById.values())] },
      mergedInto: { $exists: false },
    },
    { id: 1, isrc: 1 },
  ).lean();
  for (const track of storedSharingIsrc) {
    isrcById.set(track.id, track.isrc!);
  }

  const idsByIsrc = new Map<string, string[]>();
  for (const [id, isrc] of isrcById) {
    idsByIsrc.set(isrc, [...(idsByIsrc.get(isrc) ?? []), id]);
  }
  const sharedIds = [...idsByIsrc.values()]
    .filter((ids) => ids.length > 1)
    .flat();
  // A looked up ISRC that no other version has is simply stored
  const isrcsToStore = [...isrcById.entries()]
    .filter(
      ([id, isrc]) =>
        stillWithoutIsrc.has(id) && idsByIsrc.get(isrc)!.length === 1,
    )
    .map(([versionId, isrc]) => ({ versionId, isrc }));

  const [listens, sharedTracks] = await Promise.all([
    getListenCounts(sharedIds),
    TrackModel.find({ id: { $in: sharedIds } }, { id: 1 }).lean(),
  ]);
  const groups = planMerge(
    sharedTracks.map((track) => ({
      id: track.id,
      isrc: isrcById.get(track.id)!,
      listens: listens.get(track.id) ?? 0,
      createdAtMs: createdAtMs(track._id),
    })),
  );
  return { groups, listens, isrcsToStore };
};

export interface VersionSummary {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumImages: { url: string; width: number; height: number }[];
  listens: number;
}

export const getMergePlan = async () => {
  const { groups, listens, isrcsToStore } = await computePlan();
  const ids = groups.flatMap((g) => [g.primaryId, ...g.versionIds]);
  const tracks = await TrackModel.find(
    { id: { $in: ids } },
    { id: 1, name: 1, album: 1, artists: 1 },
  ).lean();
  const [albums, artists] = await Promise.all([
    AlbumModel.find(
      { id: { $in: tracks.map((t) => t.album) } },
      { id: 1, name: 1, images: 1 },
    ).lean(),
    ArtistModel.find(
      { id: { $in: tracks.flatMap((t) => t.artists.slice(0, 1)) } },
      { id: 1, name: 1 },
    ).lean(),
  ]);
  const trackById = new Map(tracks.map((t) => [t.id, t]));
  const albumById = new Map(albums.map((a) => [a.id, a]));
  const artistName = new Map(artists.map((a) => [a.id, a.name]));
  const summary = (id: string): VersionSummary => {
    const track = trackById.get(id);
    const album = albumById.get(track?.album ?? "");
    return {
      id,
      name: track?.name ?? id,
      artist: artistName.get(track?.artists[0] ?? "") ?? "",
      album: album?.name ?? "",
      albumImages: album?.images ?? [],
      listens: listens.get(id) ?? 0,
    };
  };

  const details = groups.map((g) => ({
    isrc: g.isrc,
    primary: summary(g.primaryId),
    versions: g.versionIds.map(summary),
  }));
  return {
    groups: details,
    versionsToMerge: groups.reduce((n, g) => n + g.versionIds.length, 0),
    listensToMove: details.reduce(
      (n, g) => n + g.versions.reduce((m, v) => m + v.listens, 0),
      0,
    ),
    isrcsToStore: isrcsToStore.length,
  };
};

export type MergePlan = Awaited<ReturnType<typeof getMergePlan>>;

// The primary versions still stored, with the versions merged into them
const getVersionIdsByPrimaryId = async () => {
  const merged = await TrackModel.find(
    { mergedInto: { $exists: true } },
    { id: 1, mergedInto: 1 },
  ).lean();
  const versionIdsByPrimaryId = new Map<string, string[]>();
  for (const track of merged) {
    versionIdsByPrimaryId.set(track.mergedInto!, [
      ...(versionIdsByPrimaryId.get(track.mergedInto!) ?? []),
      track.id,
    ]);
  }
  // Moved to a version that is not stored, listens would join no track
  const stored = new Set(
    await TrackModel.distinct("id", {
      id: { $in: [...versionIdsByPrimaryId.keys()] },
    }),
  );
  for (const primaryId of versionIdsByPrimaryId.keys()) {
    if (!stored.has(primaryId)) {
      versionIdsByPrimaryId.delete(primaryId);
    }
  }
  return versionIdsByPrimaryId;
};

// Points the listens of these versions at their primary version
const moveListens = async (versionIds: string[], primaryId: string) => {
  let moved = 0;
  for (const batch of chunk(versionIds, UPDATE_BATCH_SIZE)) {
    const update = await InfosModel.updateMany(
      { id: { $in: batch } },
      { $set: { id: primaryId } },
    );
    moved += update.modifiedCount;
  }
  return moved;
};

// An import can write a listen of a version just before the merge marks it,
// after its listens were moved: every merged version is swept at the end,
// which also finishes a merge cut short. A version merged into another merged
// one reaches its primary version on the next sweep.
const moveListensLeftOnVersions = async () => {
  let moved = 0;
  for (let sweep = 0; sweep < MAX_MERGE_CHAIN; sweep += 1) {
    let movedInSweep = 0;
    for (const [primaryId, versionIds] of await getVersionIdsByPrimaryId()) {
      movedInSweep += await moveListens(versionIds, primaryId);
    }
    moved += movedInSweep;
    if (movedInSweep === 0) {
      break;
    }
  }
  return moved;
};

const mergeGroup = async ({ isrc, primaryId, versionIds }: MergeGroup) => {
  const listensMoved = await moveListens(versionIds, primaryId);
  let versionsMerged = 0;
  for (const batch of chunk(versionIds, UPDATE_BATCH_SIZE)) {
    // The ISRC is unique: the versions give theirs up before the primary one
    // takes it
    const tracks = await TrackModel.updateMany(
      { id: { $in: batch }, mergedInto: { $exists: false } },
      { $set: { mergedInto: primaryId }, $unset: { isrc: "" } },
    );
    versionsMerged += tracks.modifiedCount;
  }
  await TrackModel.updateOne(
    { id: primaryId, mergedInto: { $exists: false } },
    { $set: { isrc } },
  );
  return { listensMoved, versionsMerged };
};

// Plans again from the current data, and merges only the groups the admin saw
// as they are now: a version found since is never merged unseen.
export const applyMergePlan = async (shown: MergeGroup[]) => {
  const { groups, isrcsToStore } = await computePlan();
  if (isrcsToStore.length > 0) {
    // A version stored since the plan may hold one of these ISRCs already:
    // the unique index refuses it, the others are stored, and the next
    // lookup of the plan sees the two versions as a song to merge.
    await TrackModel.bulkWrite(
      isrcsToStore.map(({ versionId, isrc }) => ({
        updateOne: {
          filter: { ...withoutIsrc, id: versionId },
          update: { $set: { isrc } },
        },
      })),
      { ordered: false },
    ).catch((error: unknown) =>
      logger.warn("Some looked up ISRCs could not be stored", error),
    );
  }
  let listensMoved = 0;
  let versionsMerged = 0;
  for (const group of approvedGroups(groups, shown)) {
    const result = await mergeGroup(group);
    listensMoved += result.listensMoved;
    versionsMerged += result.versionsMerged;
  }
  listensMoved += await moveListensLeftOnVersions();
  return { versionsMerged, listensMoved };
};
