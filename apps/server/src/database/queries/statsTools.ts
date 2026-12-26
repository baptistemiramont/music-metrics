import { Timesplit } from "@music-metrics/contract";
import { PipelineStage, Types } from "mongoose";

import { getWithDefault } from "../../tools/env";
import { UNIDENTIFIED_LOCAL_ID } from "../../tools/localFiles";
import { LETTER_FOLDS } from "../../tools/text";
import { User } from "../schemas/user";

// The album a listen was played from, set as album: the one at listenedField,
// or the album of the primary version of its song, at primaryVersionField,
// when the first is gone.
export const albumPlayedFrom = (
  listenedField: string,
  primaryVersionField: string,
): PipelineStage[] => [
  {
    $lookup: {
      from: "albums",
      localField: listenedField,
      foreignField: "id",
      as: "listenedAlbums",
    },
  },
  {
    $lookup: {
      from: "albums",
      localField: primaryVersionField,
      foreignField: "id",
      as: "primaryVersionAlbums",
    },
  },
  {
    $set: {
      album: {
        $first: { $concatArrays: ["$listenedAlbums", "$primaryVersionAlbums"] },
      },
    },
  },
  { $unset: ["listenedAlbums", "primaryVersionAlbums"] },
];

export const basicMatch = (
  userId: string | Types.ObjectId,
  start: Date,
  end: Date,
) => [
  {
    $match: {
      owner:
        userId instanceof Types.ObjectId ? userId : new Types.ObjectId(userId),
      blacklistedBy: { $exists: 0 },
      played_at: { $gt: start, $lt: end },
    },
  },
];

// The unidentified local files are several songs, albums or artists under a
// single id: they count in the totals, never in a ranking of what this field
// holds.
export const identified = (field = "id") => ({
  [field]: { $ne: UNIDENTIFIED_LOCAL_ID },
});

export const identifiedMatch = (field: string) => ({
  $match: identified(field),
});

// A listen counts for each credited artist of its song: one row per artist,
// who takes the place of the list under artistIds, at its place in the credits.
export const perCreditedArtist: readonly PipelineStage[] = [
  { $unwind: { path: "$artistIds", includeArrayIndex: "credit" } },
];

// What a row adds to the totals of the listens: the listen on its only row, or
// on the row of its main artist, and nothing on those of its featured artists.
export const onFirstRow = (value: number | string) => ({
  $cond: [{ $gt: ["$credit", 0] }, 0, value],
});

// The artists that rank nowhere: the unidentified local one, and the ones the
// account blacklisted, even where they are featured.
export const unrankedArtists = (user: User) => [
  UNIDENTIFIED_LOCAL_ID,
  ...user.settings.blacklistedArtists,
];

// One row per credited artist of each listen, but the ones that rank nowhere.
export const rankedCreditedArtists = (user: User): PipelineStage[] => [
  ...perCreditedArtist,
  { $match: { artistIds: { $nin: unrankedArtists(user) } } },
];

export const basicMatchUsers = (
  userIds: string[] | Types.ObjectId[],
  start: Date,
  end: Date,
) => ({
  owner: {
    $in:
      userIds[0] instanceof Types.ObjectId
        ? userIds
        : userIds.map((id) => new Types.ObjectId(id)),
  },
  blacklistedBy: { $exists: 0 },
  played_at: { $gt: start, $lt: end },
});

export const getGroupingByTimeSplit = (timeSplit: Timesplit, prefix = "") => {
  if (prefix !== "") prefix = `${prefix}.`;
  if (timeSplit === Timesplit.all) return null;
  if (timeSplit === Timesplit.year) return { year: `$${prefix}year` };
  if (timeSplit === Timesplit.week) {
    return { year: `$${prefix}year`, week: `$${prefix}week` };
  }
  if (timeSplit === Timesplit.month) {
    return { year: `$${prefix}year`, month: `$${prefix}month` };
  }
  if (timeSplit === Timesplit.day) {
    return {
      year: `$${prefix}year`,
      month: `$${prefix}month`,
      day: `$${prefix}day`,
    };
  }
  if (timeSplit === Timesplit.hour) {
    return {
      year: `$${prefix}year`,
      month: `$${prefix}month`,
      day: `$${prefix}day`,
      hour: `$${prefix}hour`,
    };
  }
  return {};
};

export const sortByTimeSplit = (
  timeSplit: Timesplit,
  prefix = "",
): PipelineStage[] => {
  if (prefix !== "") prefix = `${prefix}.`;
  if (timeSplit === Timesplit.all) return [];
  if (timeSplit === Timesplit.year) {
    return [{ $sort: { [`${prefix}year`]: 1 } }];
  }
  if (timeSplit === Timesplit.week) {
    return [{ $sort: { [`${prefix}year`]: 1, [`${prefix}week`]: 1 } }];
  }
  if (timeSplit === Timesplit.month) {
    return [{ $sort: { [`${prefix}year`]: 1, [`${prefix}month`]: 1 } }];
  }
  if (timeSplit === Timesplit.day) {
    return [
      {
        $sort: {
          [`${prefix}year`]: 1,
          [`${prefix}month`]: 1,
          [`${prefix}day`]: 1,
        },
      },
    ];
  }
  if (timeSplit === Timesplit.hour) {
    return [
      {
        $sort: {
          [`${prefix}year`]: 1,
          [`${prefix}month`]: 1,
          [`${prefix}day`]: 1,
          [`${prefix}hour`]: 1,
        },
      },
    ];
  }
  return [];
};

// A field of the date of a listen, as its year or its hour, in the time zone
// of the statistics.
const dateField = (operator: string, userTimezone: string | undefined) => ({
  [operator]: {
    date: "$played_at",
    timezone: userTimezone ?? getWithDefault("TIMEZONE", "Europe/Paris"),
  },
});

export const hourOfListen = (userTimezone: string | undefined) =>
  dateField("$hour", userTimezone);

// The fields of the date of a listen that this time split groups by, and no
// other: each one is computed for every listen of the period, and takes longer
// than adding the listens up.
export const getGroupByDateProjection = (
  userTimezone: string | undefined,
  timeSplit: Timesplit,
) => {
  const fields = {
    year: dateField("$year", userTimezone),
    month: dateField("$month", userTimezone),
    day: dateField("$dayOfMonth", userTimezone),
    week: dateField("$week", userTimezone),
    hour: hourOfListen(userTimezone),
  };
  const grouping = getGroupingByTimeSplit(timeSplit) ?? {};
  return Object.fromEntries(
    Object.entries(fields).filter(([field]) => field in grouping),
  );
};

// Spotify dates some albums 0000, and nothing it plays came out before.
const FIRST_RELEASE_YEAR = 1900;

// The year of a release date, "1975", "1975-06" or "1975-06-01", or null when
// it is empty or not a year.
export const yearOf = (releaseDate: string) => ({
  $let: {
    vars: {
      year: {
        $convert: {
          input: { $first: { $split: [releaseDate, "-"] } },
          to: "int",
          onError: null,
          onNull: null,
        },
      },
    },
    in: { $cond: [{ $gte: ["$$year", FIRST_RELEASE_YEAR] }, "$$year", null] },
  },
});

export const getTrackSumType = (user: User, idField = "$track.duration_ms") => {
  if (user.settings.metricUsed === "number") {
    return 1;
  }
  if (user.settings.metricUsed === "duration") {
    return idField;
  }
  return 1;
};

export function getTrackSortType(user: User) {
  if (user.settings.metricUsed === "number") {
    return "count";
  }
  if (user.settings.metricUsed === "duration") {
    return "duration_ms";
  }
  return "duration_ms";
}

export const lightTrackLookupPipeline = (idField = "id") => ({
  let: { id: `$${idField}` },
  pipeline: [
    { $match: { $expr: { $eq: ["$id", "$$id"] } } },
    {
      $project: {
        _id: 1,
        id: 1,
        name: 1,
        artists: 1,
        album: 1,
        images: 1,
        duration_ms: 1,
        is_local: 1,
      },
    },
  ],
  from: "tracks",
  as: "track",
});

export const lightAlbumLookupPipeline = (idField = "track.album") => ({
  let: { id: `$${idField}` },
  pipeline: [
    { $match: { $expr: { $eq: ["$id", "$$id"] } } },
    { $project: { _id: 1, id: 1, name: 1, artists: 1, images: 1 } },
  ],
  from: "albums",
  as: "album",
});

export const lightArtistLookupPipeline = (
  idField = "track.artists",
  isFieldArray = true,
) => ({
  let: { id: isFieldArray ? { $first: `$${idField}` } : `$${idField}` },
  pipeline: [
    { $match: { $expr: { $eq: ["$id", "$$id"] } } },
    { $project: { _id: 1, id: 1, name: 1, images: 1, genres: 1 } },
  ],
  from: "artists",
  as: "artist",
});

// A name as it is sorted: lowercase and without accents. Most names hold
// printable ASCII only, which lowercase alone folds.
export const folded = (name: unknown) => ({
  $let: {
    vars: { lower: { $toLower: name } },
    in: {
      $cond: [
        { $regexMatch: { input: "$$lower", regex: /[^ -~]/ } },
        {
          $reduce: {
            input: { $literal: LETTER_FOLDS },
            initialValue: "$$lower",
            in: {
              $replaceAll: {
                input: "$$value",
                find: { $first: "$$this" },
                replacement: { $last: "$$this" },
              },
            },
          },
        },
        "$$lower",
      ],
    },
  },
});

// The rank of each item, best first by this field, those tied by their id: the
// place after the items above it, and among the tied ones. A window gives a
// place by a single field only.
export const ranked = (field: string): PipelineStage.FacetPipelineStage[] => [
  {
    $setWindowFields: {
      sortBy: { [field]: -1 },
      output: { tiedRank: { $rank: {} } },
    },
  },
  {
    $setWindowFields: {
      partitionBy: `$${field}`,
      sortBy: { _id: 1 },
      output: { amongTied: { $documentNumber: {} } },
    },
  },
  { $set: { rank: { $add: ["$tiedRank", "$amongTied", -1] } } },
  { $unset: ["tiedRank", "amongTied"] },
];
