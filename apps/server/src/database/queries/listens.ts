import { Types } from "mongoose";

import { minOfArray } from "../../tools/arrays";
import { StoredListen } from "../../tools/importers/storedPlays";
import { LOCAL_ID } from "../../tools/localFiles";
import { InfosModel, UserModel } from "../Models";
import { Infos, removed } from "../schemas/info";
import { storeFirstListenedAtIfLess } from "./user";

// A listen as the polling, an import or the local files give it: its main
// artist and whether it counts follow from its credits.
export type NewListen = Omit<
  Infos,
  "owner" | "primaryArtistId" | "blacklistedBy"
>;

type Reason = NonNullable<Infos["blacklistedBy"]>[number];

const ofAccount = (userId: string) => ({ owner: new Types.ObjectId(userId) });

// Read as the listens are written rather than as the account was when the
// polling or an import began, hours before for an import.
const blacklistOf = async (userId: string) =>
  (await UserModel.findById(userId, { "settings.blacklistedArtists": 1 }))
    ?.settings.blacklistedArtists ?? [];

// Stores the listens of the account, but those without an artist, and gives
// the listens stored, with their ids. One whose main artist the account
// blacklisted counts nowhere.
export const addListens = async (userId: string, listens: NewListen[]) => {
  const blacklist = await blacklistOf(userId);
  const stored = await InfosModel.insertMany(
    listens.flatMap((listen) => {
      const [primaryArtistId] = listen.artistIds;
      if (!primaryArtistId) {
        return [];
      }
      return [
        {
          ...listen,
          ...ofAccount(userId),
          primaryArtistId,
          ...(blacklist.includes(primaryArtistId)
            ? { blacklistedBy: ["artist" as const] }
            : {}),
        },
      ];
    }),
  );
  const first = minOfArray(stored, (listen) => listen.played_at.getTime());
  if (first) {
    await storeFirstListenedAtIfLess(userId, new Date(first.min));
  }
  return stored;
};

const reasons = { $ifNull: ["$blacklistedBy", []] };

// The stages of an update that mark the listens with this reason to count
// nowhere where the condition holds, and unmark them elsewhere. A listen left
// without a reason counts again: none keeps an empty list.
export const markedWhere = (reason: Reason, condition: boolean | object) => [
  {
    $set: {
      blacklistedBy: {
        $cond: [
          condition,
          { $setUnion: [reasons, [reason]] },
          { $setDifference: [reasons, [reason]] },
        ],
      },
    },
  },
  {
    $set: {
      blacklistedBy: {
        $cond: [
          { $eq: [{ $size: "$blacklistedBy" }, 0] },
          "$$REMOVE",
          "$blacklistedBy",
        ],
      },
    },
  },
];

const updateListens = (
  filter: Record<string, unknown>,
  update: Record<string, unknown>[],
) => InfosModel.updateMany(filter, update, { updatePipeline: true });

const listensById = (userId: string, listenIds: string[]) => ({
  ...ofAccount(userId),
  _id: { $in: listenIds.map((id) => new Types.ObjectId(id)) },
});

// They stay stored, so that the polling and the imports still know them as
// the same plays and do not store them again.
export const removeListens = (userId: string, listenIds: string[]) =>
  updateListens(
    listensById(userId, listenIds),
    markedWhere(removed.blacklistedBy, true),
  );

// These listens of the account, or all those it removed, count again.
export const restoreListens = (userId: string, listenIds?: string[]) =>
  updateListens(
    {
      ...(listenIds ? listensById(userId, listenIds) : ofAccount(userId)),
      ...removed,
    },
    markedWhere(removed.blacklistedBy, false),
  );

// The listens of the versions the artist is the main artist of count nowhere
// while the account blacklists them, but on the artist's own page.
export const markListensOfArtist = (
  userId: string,
  artistId: string,
  blacklisted: boolean,
) =>
  updateListens(
    { ...ofAccount(userId), primaryArtistId: artistId },
    markedWhere("artist", blacklisted),
  );

export const blacklistArtist = async (userId: string, artistId: string) => {
  await UserModel.findByIdAndUpdate(userId, {
    $push: { "settings.blacklistedArtists": artistId },
  });
  await markListensOfArtist(userId, artistId, true);
};

export const unblacklistArtist = async (userId: string, artistId: string) => {
  await UserModel.findByIdAndUpdate(userId, {
    $pull: { "settings.blacklistedArtists": artistId },
  });
  await markListensOfArtist(userId, artistId, false);
};

// Writes these values on the listens of the account: they count or not as
// their new main artist does. One the account removed stays removed.
const rewriteListens = async (
  userId: string,
  filter: Record<string, unknown>,
  values: Pick<NewListen, "albumId" | "artistIds"> & Partial<NewListen>,
) => {
  const [primaryArtistId = ""] = values.artistIds;
  const blacklist = await blacklistOf(userId);
  return updateListens({ ...filter, ...ofAccount(userId) }, [
    {
      $set: Object.fromEntries(
        Object.entries({ ...values, primaryArtistId }).map(([key, value]) => [
          key,
          { $literal: value },
        ]),
      ),
    },
    ...markedWhere("artist", blacklist.includes(primaryArtistId)),
  ]);
};

// The listen of the account is this one, as an import reads it again.
export const correctListen = (
  userId: string,
  listenId: Types.ObjectId,
  listen: NewListen,
) => rewriteListens(userId, { _id: listenId }, listen);

// The listens of the account of this version are credited to this album and
// these artists.
export const creditListensOf = (
  userId: string,
  versionId: string,
  credits: Pick<NewListen, "albumId" | "artistIds"> &
    Partial<Pick<NewListen, "durationMs">>,
) => rewriteListens(userId, { id: versionId }, credits);

// The listens of the account over this time, but those of local files.
export const getListensBetween = (userId: string, start: Date, end: Date) =>
  InfosModel.find(
    {
      owner: userId,
      played_at: { $gte: start, $lte: end },
      id: { $not: LOCAL_ID },
    },
    { id: 1, played_at: 1, playedMs: 1 },
  ).lean<(StoredListen & Pick<Infos, "id"> & { _id: Types.ObjectId })[]>();

// Its listens, whoever listened to it, get what Spotify tells about it.
export const creditEveryListenOf = async (
  versionId: string,
  credits: Pick<Infos, "albumId" | "artistIds" | "durationMs">,
) => {
  for (const owner of await InfosModel.distinct("owner", { id: versionId })) {
    await creditListensOf(owner.toString(), versionId, credits);
  }
};

export const moveListensTo = (versionId: string, primaryId: string) =>
  InfosModel.updateMany({ id: versionId }, { $set: { id: primaryId } });

// The time an export gives a listen the server recorded: with how long it was
// played, it names the same play in every export.
export const timeListens = (
  listens: { _id: unknown; playedAt: Date; playedMs: number }[],
) =>
  InfosModel.bulkWrite(
    listens.map(({ _id, playedAt, playedMs }) => ({
      updateOne: {
        filter: { _id: _id as Types.ObjectId },
        update: { $set: { played_at: playedAt, playedMs } },
      },
    })),
  );

// The listens of these versions, whoever listened to them.
export const getEveryListenOf = (versionId: string) =>
  InfosModel.find(
    { id: versionId },
    { owner: 1, id: 1, played_at: 1, playedMs: 1 },
  ).lean();

export const deleteListens = (ids: Types.ObjectId[]) =>
  InfosModel.deleteMany({ _id: { $in: ids } });
