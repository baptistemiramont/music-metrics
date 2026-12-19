import { findDives, listeningOf } from "../../tools/deepDives";
import { ArtistModel, InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { User } from "../schemas/user";
import { statsTimezone, WEEK_STARTS_ON } from "./days";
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
  const res = await InfosModel.aggregate([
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

export const getMostListenedSongOfArtist = async (
  user: User,
  artistId: string,
  count: number,
) => {
  const res = await InfosModel.aggregate([
    listensOf(user, artistId),
    { $group: { _id: "$id", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: count },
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
  return res;
};

export const getTotalListeningOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate([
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

export const getMostListenedAlbumOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate([
    listensOf(user, artistId),
    // The album listened, which a merged version keeps
    { $group: { _id: "$albumId", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    {
      $lookup: {
        from: "albums",
        localField: "_id",
        foreignField: "id",
        as: "album",
      },
    },
    { $unwind: "$album" },
    { $limit: 10 },
  ]);
  return res;
};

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
      WEEK_STARTS_ON,
    ),
  };
};
