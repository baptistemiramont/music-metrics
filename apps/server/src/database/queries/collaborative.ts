import { CollaborativeMode } from "@music-metrics/contract";
import { PipelineStage, Types } from "mongoose";

import { InfosModel, UserModel } from "../Models";
import { LightSong } from "../schemas/types";
import { ItemType } from "./itemType";
import {
  basicMatchUsers,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
} from "./statsTools";

// The shares of an item, beside its listens, those of the period and its share
// for each account, in fields named after its id
type Affinity = {
  _id: string;
  average_percents: number;
  minima: number;
  [ofAccount: string]: unknown;
};

// The items the accounts share most, ranked by the share of its listens each
// account gives them: the average of the shares, or the smallest one. The
// details are the stages that complete an item.
const getCollaborativeBest = async <Details>(
  itemType: ItemType,
  userIds: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
  limit: number,
  details: PipelineStage[],
) => {
  const owners = userIds.map((id) => new Types.ObjectId(id));
  const match = basicMatchUsers(owners, start, end);
  const accounts = await UserModel.find({ _id: { $in: owners } });
  // A field for each account, named after its id.
  const perAccount = (
    field: (owner: Types.ObjectId, id: string) => [string, unknown],
  ) =>
    Object.fromEntries(owners.map((owner) => field(owner, owner.toString())));
  const percents = owners.map((owner) => `$percent_${owner.toString()}`);

  // The listens of each account in the period, which its shares are taken
  // of. Counted apart: pushing every listen into a single array to count them
  // goes over the 100 MB MongoDB lets a $push hold, on a long history.
  const totals = await InfosModel.aggregate<{
    _id: Types.ObjectId;
    count: number;
  }>([{ $match: match }, { $group: { _id: "$owner", count: { $sum: 1 } } }]);
  const totalOf = (owner: Types.ObjectId) =>
    totals.find(({ _id }) => _id.equals(owner))?.count ?? 0;

  return InfosModel.aggregate<Affinity & Details>([
    { $match: match },
    ...itemType.rows,
    // Each account leaves out the items it ranks nowhere, from its own rows.
    {
      $match: {
        $or: accounts.map((account) => ({
          owner: account._id,
          [itemType.field.slice(1)]: { $nin: itemType.unranked(account) },
        })),
      },
    },
    {
      $group: {
        _id: itemType.field,
        ...perAccount((owner, id) => [
          id,
          { $sum: { $cond: [{ $eq: ["$owner", owner] }, 1, 0] } },
        ]),
      },
    },
    {
      $addFields: perAccount((owner, id) => [
        `total_${id}`,
        { $literal: totalOf(owner) },
      ]),
    },
    // An account that listened to nothing in the period gives each item no
    // share, as it gives none to an item it never played.
    {
      $addFields: perAccount((_, id) => [
        `percent_${id}`,
        {
          $cond: [
            { $eq: [`$total_${id}`, 0] },
            0,
            { $divide: [`$${id}`, `$total_${id}`] },
          ],
        },
      ]),
    },
    {
      $addFields: {
        average_percents: { $divide: [{ $sum: percents }, owners.length] },
        minima: { $min: percents },
      },
    },
    {
      $sort: {
        [mode === CollaborativeMode.AVERAGE ? "average_percents" : "minima"]:
          -1,
        _id: 1,
      },
    },
    { $limit: limit },
    ...details,
  ]);
};

export const getCollaborativeBestSongs = (
  userIds: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
  limit: number,
) =>
  getCollaborativeBest<LightSong>(
    ItemType.track,
    userIds,
    start,
    end,
    mode,
    limit,
    [
      { $lookup: lightTrackLookupPipeline("_id") },
      { $unwind: "$track" },
      { $lookup: lightAlbumLookupPipeline() },
      { $unwind: "$album" },
      { $lookup: lightArtistLookupPipeline() },
      { $unwind: "$artist" },
    ],
  );

// The albums are the ones listened, which a merged version keeps.
export const getCollaborativeBestAlbums = (
  userIds: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
) =>
  getCollaborativeBest<Omit<LightSong, "track">>(
    ItemType.album,
    userIds,
    start,
    end,
    mode,
    50,
    [
      { $lookup: lightAlbumLookupPipeline("_id") },
      { $unwind: "$album" },
      { $lookup: lightArtistLookupPipeline("album.artists") },
      { $unwind: "$artist" },
    ],
  );

// A listen counts for each credited artist of its song, but the ones its
// account blacklisted.
export const getCollaborativeBestArtists = (
  userIds: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
) =>
  getCollaborativeBest<Pick<LightSong, "artist">>(
    ItemType.artist,
    userIds,
    start,
    end,
    mode,
    50,
    [
      { $lookup: lightArtistLookupPipeline("_id", false) },
      { $unwind: "$artist" },
    ],
  );
