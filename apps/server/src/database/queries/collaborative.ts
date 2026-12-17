import mongoose from "mongoose";

import { InfosModel, UserModel } from "../Models";
import {
  basicMatchUsers,
  identifiedMatch,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
  unrankedArtists,
} from "./statsTools";

function fromPairs<K extends string, V>(pairs: [K, V][]) {
  return pairs.reduce<Record<K, V>>(
    (acc, [key, value]) => {
      acc[key] = value;
      return acc;
    },
    {} as Record<K, V>,
  );
}

export enum CollaborativeMode {
  AVERAGE = "average",
  MINIMA = "minima",
}

export const getCollaborativeBestSongs = (
  _users: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
  limit: number,
) => {
  const users = _users.map((u) => new mongoose.Types.ObjectId(u));
  return InfosModel.aggregate([
    { $match: basicMatchUsers(_users, start, end) },
    {
      $addFields: fromPairs(
        users.map((user) => [
          user.toString(),
          { $cond: [{ $eq: ["$owner", user] }, 1, 0] },
        ]),
      ),
    },
    {
      $group: {
        _id: null,
        data: { $push: "$$ROOT" },
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $sum: `$${user.toString()}` },
          ]),
        ),
      },
    },
    { $unwind: "$data" },
    {
      $group: {
        _id: "$data.id",
        ...fromPairs(
          users.map((user) => [
            user.toString(),
            { $sum: `$data.${user.toString()}` },
          ]),
        ),
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $first: `$total_${user.toString()}` },
          ]),
        ),
      },
    },
    identifiedMatch("_id"),
    {
      $addFields: fromPairs(
        users.map((user) => [
          `percent_${user.toString()}`,
          { $divide: [`$${user.toString()}`, `$total_${user.toString()}`] },
        ]),
      ),
    },
    {
      $addFields: {
        average_percents: {
          $divide: [
            { $sum: users.map((user) => `$percent_${user.toString()}`) },
            users.length,
          ],
        },
        minima: { $min: users.map((user) => `$percent_${user.toString()}`) },
      },
    },
    {
      $sort: {
        [mode === CollaborativeMode.AVERAGE ? "average_percents" : "minima"]:
          -1,
      },
    },
    { $limit: limit },
    { $lookup: lightTrackLookupPipeline("_id") },
    { $unwind: "$track" },
    { $lookup: lightAlbumLookupPipeline() },
    { $unwind: "$album" },
    { $lookup: lightArtistLookupPipeline() },
    { $unwind: "$artist" },
  ]);
};

export const getCollaborativeBestAlbums = (
  _users: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
) => {
  const users = _users.map((u) => new mongoose.Types.ObjectId(u));
  return InfosModel.aggregate([
    { $match: basicMatchUsers(_users, start, end) },
    {
      $addFields: fromPairs(
        users.map((user) => [
          user.toString(),
          { $cond: [{ $eq: ["$owner", user] }, 1, 0] },
        ]),
      ),
    },
    {
      $group: {
        _id: null,
        data: { $push: "$$ROOT" },
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $sum: `$${user.toString()}` },
          ]),
        ),
      },
    },
    { $unwind: "$data" },
    { $lookup: lightTrackLookupPipeline("data.id") },
    { $unwind: "$track" },
    {
      $group: {
        // The album listened, which a merged version keeps
        _id: "$data.albumId",
        ...fromPairs(
          users.map((user) => [
            user.toString(),
            { $sum: `$data.${user.toString()}` },
          ]),
        ),
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $first: `$total_${user.toString()}` },
          ]),
        ),
      },
    },
    identifiedMatch("_id"),
    {
      $addFields: fromPairs(
        users.map((user) => [
          `percent_${user.toString()}`,
          { $divide: [`$${user.toString()}`, `$total_${user.toString()}`] },
        ]),
      ),
    },
    {
      $addFields: {
        average_percents: {
          $divide: [
            { $sum: users.map((user) => `$percent_${user.toString()}`) },
            users.length,
          ],
        },
        minima: { $min: users.map((user) => `$percent_${user.toString()}`) },
      },
    },
    {
      $sort: {
        [mode === CollaborativeMode.AVERAGE ? "average_percents" : "minima"]:
          -1,
      },
    },
    { $limit: 50 },
    { $lookup: lightAlbumLookupPipeline("_id") },
    { $unwind: "$album" },
    { $lookup: lightArtistLookupPipeline("album.artists") },
    { $unwind: "$artist" },
  ]);
};

export const getCollaborativeBestArtists = async (
  _users: string[],
  start: Date,
  end: Date,
  mode: CollaborativeMode,
) => {
  const users = _users.map((u) => new mongoose.Types.ObjectId(u));
  const accounts = await UserModel.find({ _id: { $in: users } });
  return InfosModel.aggregate([
    { $match: basicMatchUsers(_users, start, end) },
    {
      $addFields: fromPairs(
        users.map((user) => [
          user.toString(),
          { $cond: [{ $eq: ["$owner", user] }, 1, 0] },
        ]),
      ),
    },
    {
      $group: {
        _id: null,
        data: { $push: "$$ROOT" },
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $sum: `$${user.toString()}` },
          ]),
        ),
      },
    },
    { $unwind: "$data" },
    // A listen counts for each credited artist of its song, but the ones its
    // account ranks nowhere.
    { $unwind: "$data.artistIds" },
    {
      $match: {
        $or: accounts.map((account) => ({
          "data.owner": account._id,
          "data.artistIds": { $nin: unrankedArtists(account) },
        })),
      },
    },
    {
      $group: {
        _id: "$data.artistIds",
        ...fromPairs(
          users.map((user) => [
            user.toString(),
            { $sum: `$data.${user.toString()}` },
          ]),
        ),
        ...fromPairs(
          users.map((user) => [
            `total_${user.toString()}`,
            { $first: `$total_${user.toString()}` },
          ]),
        ),
      },
    },
    {
      $addFields: fromPairs(
        users.map((user) => [
          `percent_${user.toString()}`,
          { $divide: [`$${user.toString()}`, `$total_${user.toString()}`] },
        ]),
      ),
    },
    {
      $addFields: {
        average_percents: {
          $divide: [
            { $sum: users.map((user) => `$percent_${user.toString()}`) },
            users.length,
          ],
        },
        minima: { $min: users.map((user) => `$percent_${user.toString()}`) },
      },
    },
    {
      $sort: {
        [mode === CollaborativeMode.AVERAGE ? "average_percents" : "minima"]:
          -1,
      },
    },
    { $limit: 50 },
    { $lookup: lightArtistLookupPipeline("_id", false) },
    { $unwind: "$artist" },
  ]);
};
