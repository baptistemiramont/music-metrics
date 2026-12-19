import { PipelineStage } from "mongoose";

import { dayNumber } from "../../tools/stretches";
import { AlbumModel, InfosModel } from "../Models";
import { User } from "../schemas/user";
import { basicMatch, unrankedArtists, yearOf } from "./statsTools";

// What came out and when: the releases, how long they waited for their first
// listen, and the release years of the songs.

// Spotify's "Various Artists", the first artist of most compilations
const VARIOUS_ARTISTS = "0LyfQWJT6nXafLPZqxe9Of";
// A release date to the year, the month or the day: "2026", "2026-03" or
// "2026-03-10"
const RELEASE_DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
// A release date to the day, the one a release delay needs
const RELEASE_DAY = /^\d{4}-\d{2}-\d{2}$/;

// The releases among these albums, with the first artist they name: the
// albums and the singles, compilations left out, as are those of Various
// Artists and of the artists that rank nowhere.
export const releasesAmong = (user: User, albumIds: string[]) =>
  AlbumModel.find(
    {
      id: { $in: albumIds },
      album_type: { $ne: "compilation" },
      "artists.0": {
        $exists: true,
        $nin: [...unrankedArtists(user), VARIOUS_ARTISTS],
      },
    },
    { _id: 0, id: 1, release_date: 1, artists: 1 },
  ).lean();

// Whether a release date lies wholly within the days from and to: a release
// dated to the month or the year comes out on any of its days.
export const releasedWithin = (released: string, from: string, to: string) => {
  if (!RELEASE_DATE.test(released)) {
    return false;
  }
  const [year, month, day] = released.split("-");
  const first = `${year}-${month ?? "01"}-${day ?? "01"}`;
  // Day 0 of the next month is the last day of this one
  const last = day
    ? first
    : new Date(Date.UTC(Number(year), Number(month ?? 12), 0))
        .toISOString()
        .slice(0, 10);
  return from <= first && last <= to;
};

// The instant of the first listen of the account before end, when it has one
export const firstListenOf = async (user: User, end: Date) => {
  const [first] = await InfosModel.aggregate<{ played_at: Date }>([
    ...basicMatch(user._id, new Date(0), end),
    { $sort: { played_at: 1 } },
    { $limit: 1 },
    { $project: { _id: 0, played_at: 1 } },
  ]);
  return first?.played_at;
};

// The days from the release of a release to its first listen, when they are
// known: released on a known day, on the first day of the history of the
// account or later, and not after its first listen. A release first heard
// before it came out had its song given another album by Spotify.
export const releaseDelay = (
  released: string,
  firstListenedOn: string,
  historyStart: string,
) => {
  if (!RELEASE_DAY.test(released) || released < historyStart) {
    return null;
  }
  const delay = dayNumber(firstListenedOn) - dayNumber(released);
  return delay >= 0 ? delay : null;
};

// The stages that give the song under _id its releaseYear: the earliest
// release year of the albums of its version and of the versions merged into
// it, null when none gives one.
export const withReleaseYear: PipelineStage[] = [
  {
    $lookup: {
      from: "tracks",
      localField: "_id",
      foreignField: "id",
      pipeline: [{ $project: { _id: 0, album: 1 } }],
      as: "version",
    },
  },
  {
    $lookup: {
      from: "tracks",
      localField: "_id",
      foreignField: "mergedInto",
      pipeline: [{ $project: { _id: 0, album: 1 } }],
      as: "merged",
    },
  },
  {
    $set: { albumIds: { $concatArrays: ["$version.album", "$merged.album"] } },
  },
  {
    $lookup: {
      from: "albums",
      localField: "albumIds",
      foreignField: "id",
      pipeline: [{ $project: { _id: 0, year: yearOf("$release_date") } }],
      as: "albums",
    },
  },
  { $set: { releaseYear: { $min: "$albums.year" } } },
  { $unset: ["version", "merged", "albumIds", "albums"] },
];
