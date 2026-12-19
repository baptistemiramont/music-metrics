import { PipelineStage } from "mongoose";

import { UNIDENTIFIED_LOCAL_ID } from "../../tools/localFiles";
import { dayNumber } from "../../tools/stretches";
import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { Listened } from "../schemas/recap";
import { User } from "../schemas/user";
import { dayIn, firstDayIn, lastDayIn, statsTimezone } from "./days";
import { rankedAsTops } from "./ranking";
import {
  firstListenOf,
  releaseDelay,
  releasedWithin,
  releasesAmong,
  withReleaseYear,
} from "./releases";
import { albumsShown, artistsShown, songsShown } from "./shown";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  identifiedMatch,
  perCreditedArtist,
  rankedCreditedArtists,
  sortByTimeSplit,
} from "./statsTools";

// What a period brought: its discoveries, the songs and the artists first
// heard in it, and the returns of artists.

// The listens of the period and their time, out of all those read from
// before it
const inPeriod = (start: Date) => ({ $gt: ["$played_at", start] });
const listenedInPeriod = (start: Date) => ({
  listens: { $sum: { $cond: [inPeriod(start), 1, 0] } },
  durationMs: { $sum: { $cond: [inPeriod(start), "$durationMs", 0] } },
});

// All the listening of the period
const periodListeningOf = async (user: User, start: Date, end: Date) => {
  const [listened] = await InfosModel.aggregate<Listened>([
    ...basicMatch(user._id, start, end),
    {
      $group: {
        _id: null,
        listens: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
      },
    },
    { $project: { _id: 0 } },
  ]);
  return listened ?? { listens: 0, durationMs: 0 };
};

// The instant each artist was first credited on a listen, before end
const firstCredits = async (user: User, end: Date) => {
  const artists = await InfosModel.aggregate<{ _id: string; first: Date }>([
    ...basicMatch(user._id, new Date(0), end),
    ...perCreditedArtist,
    { $group: { _id: "$artistIds", first: { $min: "$played_at" } } },
  ]);
  return new Map(artists.map(({ _id, first }) => [_id, first]));
};

interface NewSong extends Listened {
  _id: string;
  // Its first listen, and the main artist of the version played then
  first: { played_at: Date; artist: string };
}

// The songs first heard in the period, then these stages
const firstHeardSongs = <Song extends NewSong>(
  user: User,
  start: Date,
  end: Date,
  stages: PipelineStage[] = [],
) =>
  InfosModel.aggregate<Song>([
    ...basicMatch(user._id, new Date(0), end),
    identifiedMatch("id"),
    {
      $group: {
        _id: "$id",
        // Documents compare field by field: the earliest listen
        first: {
          $min: { played_at: "$played_at", artist: "$primaryArtistId" },
        },
        ...listenedInPeriod(start),
      },
    },
    { $match: { "first.played_at": { $gt: start } } },
    ...stages,
  ]);

// The songs first heard in the period, ranked as the tops rank them, the
// limit first or all of them, those by an artist credited before the period,
// and their listening against all the listening of the period.
export const getNewSongs = async (
  user: User,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const [songs, credited, periodListened] = await Promise.all([
    firstHeardSongs(user, start, end),
    firstCredits(user, end),
    periodListeningOf(user, start, end),
  ]);
  const byKnownArtist = ({ first }: NewSong) =>
    (credited.get(first.artist) ?? end) <= start;

  const listed = rankedAsTops(user, songs).slice(0, limit ?? songs.length);
  const details = await songsShown(listed.map(({ _id }) => _id));
  const timezone = statsTimezone(user);

  return {
    count: songs.length,
    byKnownArtists: songs.filter(byKnownArtist).length,
    listened: songs.reduce(
      (sum, { listens, durationMs }) => ({
        listens: sum.listens + listens,
        durationMs: sum.durationMs + durationMs,
      }),
      { listens: 0, durationMs: 0 },
    ),
    periodListened,
    items: listed.flatMap((newSong) => {
      const song = details.get(newSong._id);
      return song
        ? [
            {
              id: newSong._id,
              listens: newSong.listens,
              durationMs: newSong.durationMs,
              firstListenedOn: dayIn(timezone, newSong.first.played_at),
              byKnownArtist: byKnownArtist(newSong),
              ...song,
            },
          ]
        : [];
    }),
  };
};

// A late discovery came out LATE_YEARS years or more before the year of its
// first listen
const LATE_YEARS = 5;

interface DatedNewSong extends NewSong {
  releaseYear: number | null;
}

// The late discoveries of the period, ranked as the tops rank them, the limit
// first or all of them, with their release year and the years from it to the
// year of their first listen.
export const getLateDiscoveries = async (
  user: User,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const songs = await firstHeardSongs<DatedNewSong>(
    user,
    start,
    end,
    withReleaseYear,
  );
  const late = songs.flatMap(({ first, releaseYear, ...song }) => {
    if (releaseYear === null) {
      return [];
    }
    const firstListenedOn = dayIn(timezone, first.played_at);
    const yearsLater = Number(firstListenedOn.slice(0, 4)) - releaseYear;
    return yearsLater >= LATE_YEARS
      ? [{ ...song, releaseYear, yearsLater, firstListenedOn }]
      : [];
  });

  const listed = rankedAsTops(user, late).slice(0, limit ?? late.length);
  const details = await songsShown(listed.map(({ _id }) => _id));
  return {
    count: late.length,
    items: listed.flatMap(({ _id, ...lateSong }) => {
      const song = details.get(_id);
      return song ? [{ id: _id, ...lateSong, ...song }] : [];
    }),
  };
};

// A step of a period, from an hour to a year, or the whole period, with
// all its listening and that of the songs first heard in it.
export interface ExplorationStep {
  _id: Record<string, number> | null;
  listened: Listened;
  newListened: Listened;
}

// The exploration of each step of the period, in the time zone of the
// statistics, the steps without a listen left out. The unidentified local
// files count in the listening of a step, never as new.
export const getExploration = (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) =>
  InfosModel.aggregate<ExplorationStep>([
    ...basicMatch(user._id, new Date(0), end),
    {
      $setWindowFields: {
        partitionBy: "$id",
        output: { first: { $min: "$played_at" } },
      },
    },
    { $match: { played_at: { $gt: start } } },
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        id: 1,
        durationMs: 1,
        played_at: 1,
        first: 1,
      },
    },
    // Each song of each step, first heard in it when its first listen is its
    // earliest one in the step
    {
      $group: {
        _id: { step: getGroupingByTimeSplit(timeSplit), song: "$id" },
        listens: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
        earliest: { $min: "$played_at" },
        first: { $first: "$first" },
      },
    },
    {
      $set: {
        isNew: {
          $and: [
            { $eq: ["$earliest", "$first"] },
            { $ne: ["$_id.song", UNIDENTIFIED_LOCAL_ID] },
          ],
        },
      },
    },
    {
      $group: {
        _id: "$_id.step",
        listens: { $sum: "$listens" },
        durationMs: { $sum: "$durationMs" },
        newListens: { $sum: { $cond: ["$isNew", "$listens", 0] } },
        newDurationMs: { $sum: { $cond: ["$isNew", "$durationMs", 0] } },
      },
    },
    {
      $project: {
        listened: { listens: "$listens", durationMs: "$durationMs" },
        newListened: { listens: "$newListens", durationMs: "$newDurationMs" },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

interface ArtistDiscovery extends Listened {
  _id: string;
  first: Date;
}

// The artist discoveries, ranked as the tops rank them, the limit first or
// all of them, with the day of their first listen
const listedDiscoveries = async (
  user: User,
  artists: ArtistDiscovery[],
  limit?: number,
) => {
  const listed = rankedAsTops(user, artists).slice(0, limit ?? artists.length);
  const details = await artistsShown(listed.map(({ _id }) => _id));
  const timezone = statsTimezone(user);
  return listed.flatMap(({ _id, first, listens, durationMs }) => {
    const artist = details.get(_id);
    return artist
      ? [
          {
            id: _id,
            listens,
            durationMs,
            firstListenedOn: dayIn(timezone, first),
            artist,
          },
        ]
      : [];
  });
};

// The artists first credited on a listen in the period, as main or featured
// artists, ranked as the tops rank them, the limit first or all of them.
export const getNewArtists = async (
  user: User,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const artists = await InfosModel.aggregate<ArtistDiscovery>([
    ...basicMatch(user._id, new Date(0), end),
    ...rankedCreditedArtists(user),
    {
      $group: {
        _id: "$artistIds",
        first: { $min: "$played_at" },
        ...listenedInPeriod(start),
      },
    },
    { $match: { first: { $gt: start } } },
  ]);
  return {
    count: artists.length,
    items: await listedDiscoveries(user, artists, limit),
  };
};

// A lasting discovery was played LASTING_LISTENS times from
// LASTING_AFTER_DAYS days after its first listen, days of the time zone of the
// statistics, among the artist discoveries played LASTING_LISTENS times at
// least. The others are faded from TOO_SOON_DAYS days after it, too soon to
// tell before.
const LASTING_LISTENS = 3;
const LASTING_AFTER_DAYS = 91;
const TOO_SOON_DAYS = 121;

interface JudgedDiscovery extends ArtistDiscovery {
  // All its listens up to now, those of its listening from LASTING_AFTER_DAYS
  // days after its first listen in listens
  total: number;
}

// The artists first credited in the period and played LASTING_LISTENS times
// at least up to now: how many faded and how many it is too soon to tell,
// and the lasting ones, ranked as the tops rank them by their listening from
// LASTING_AFTER_DAYS days after their first listen, the limit first or all of
// them.
export const getLastingDiscoveries = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const artists = await InfosModel.aggregate<JudgedDiscovery>([
    ...basicMatch(user._id, new Date(0), now),
    ...rankedCreditedArtists(user),
    {
      $setWindowFields: {
        partitionBy: "$artistIds",
        output: { first: { $min: "$played_at" } },
      },
    },
    { $match: { first: { $gt: start, $lt: end } } },
    {
      $set: {
        lastingListen: {
          $gte: [
            {
              $dateDiff: {
                startDate: "$first",
                endDate: "$played_at",
                unit: "day",
                timezone,
              },
            },
            LASTING_AFTER_DAYS,
          ],
        },
      },
    },
    {
      $group: {
        _id: "$artistIds",
        first: { $first: "$first" },
        total: { $sum: 1 },
        listens: { $sum: { $cond: ["$lastingListen", 1, 0] } },
        durationMs: { $sum: { $cond: ["$lastingListen", "$durationMs", 0] } },
      },
    },
    { $match: { total: { $gte: LASTING_LISTENS } } },
  ]);
  const today = dayNumber(dayIn(timezone, now));
  const lasting = artists.filter(({ listens }) => listens >= LASTING_LISTENS);
  const tooSoon = artists.filter(
    ({ listens, first }) =>
      listens < LASTING_LISTENS &&
      today - dayNumber(dayIn(timezone, first)) < TOO_SOON_DAYS,
  ).length;

  return {
    count: lasting.length,
    faded: artists.length - lasting.length - tooSoon,
    tooSoon,
    items: await listedDiscoveries(user, lasting, limit),
  };
};

// A return comes RETURN_DAYS days or more after the last listen of the
// artist, days of the time zone of the statistics, who had RETURN_LISTENS
// listens at least before
export const RETURN_DAYS = 182;
export const RETURN_LISTENS = 10;

interface ArtistReturns extends Listened {
  _id: string;
  returns: number;
  // The first return of the period, and the listen before it
  first: { played_at: Date; previous: Date };
}

// The artists that returned in the period, ranked as the tops rank them by
// their listening from their first return in it, the limit first or all of
// them, and how many returns they made.
export const getReturns = async (
  user: User,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const artists = await InfosModel.aggregate<ArtistReturns>([
    ...basicMatch(user._id, new Date(0), end),
    ...rankedCreditedArtists(user),
    {
      $setWindowFields: {
        partitionBy: "$artistIds",
        sortBy: { played_at: 1 },
        output: {
          previous: { $shift: { output: "$played_at", by: -1 } },
          // From 1, the listens before it and itself
          rank: { $documentNumber: {} },
        },
      },
    },
    {
      $set: {
        returned: {
          $and: [
            { $gt: ["$played_at", start] },
            { $gt: ["$rank", RETURN_LISTENS] },
            {
              $gte: [
                {
                  $dateDiff: {
                    startDate: "$previous",
                    endDate: "$played_at",
                    unit: "day",
                    timezone,
                  },
                },
                RETURN_DAYS,
              ],
            },
          ],
        },
      },
    },
    {
      $setWindowFields: {
        partitionBy: "$artistIds",
        sortBy: { played_at: 1 },
        output: {
          // 1 from a return of the period on, 0 before
          afterReturn: {
            $max: { $cond: ["$returned", 1, 0] },
            window: { documents: ["unbounded", "current"] },
          },
        },
      },
    },
    { $match: { played_at: { $gt: start } } },
    {
      $group: {
        _id: "$artistIds",
        returns: { $sum: { $cond: ["$returned", 1, 0] } },
        // Documents compare field by field: the earliest, nulls left out
        first: {
          $min: {
            $cond: [
              "$returned",
              { played_at: "$played_at", previous: "$previous" },
              null,
            ],
          },
        },
        listens: { $sum: "$afterReturn" },
        durationMs: { $sum: { $multiply: ["$afterReturn", "$durationMs"] } },
      },
    },
    { $match: { returns: { $gt: 0 } } },
  ]);
  const listed = rankedAsTops(user, artists).slice(0, limit ?? artists.length);
  const details = await artistsShown(listed.map(({ _id }) => _id));

  return {
    count: artists.length,
    returns: artists.reduce((sum, { returns }) => sum + returns, 0),
    items: listed.flatMap(({ _id, returns, first, listens, durationMs }) => {
      const artist = details.get(_id);
      return artist
        ? [
            {
              id: _id,
              returns,
              backOn: dayIn(timezone, first.played_at),
              lastHeardOn: dayIn(timezone, first.previous),
              listens,
              durationMs,
              artist,
            },
          ]
        : [];
    }),
  };
};

interface ListenedAlbum extends Listened {
  _id: string;
  first: Date;
}

// The releases out in the period and listened in it, ranked as the tops rank
// them, the limit first or all of them, with their release date and their
// release delay when it is known.
export const getReleases = async (
  user: User,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const [albums, firstListen] = await Promise.all([
    InfosModel.aggregate<ListenedAlbum>([
      ...basicMatch(user._id, new Date(0), end),
      identifiedMatch("albumId"),
      {
        $group: {
          _id: "$albumId",
          first: { $min: "$played_at" },
          ...listenedInPeriod(start),
        },
      },
      { $match: { listens: { $gt: 0 } } },
    ]),
    firstListenOf(user, end),
  ]);
  if (!firstListen) {
    return { count: 0, items: [] };
  }
  const historyStart = dayIn(timezone, firstListen);
  const from = firstDayIn(timezone, start);
  const to = lastDayIn(timezone, end);
  const releaseDates = new Map(
    (
      await releasesAmong(
        user,
        albums.map(({ _id }) => _id),
      )
    )
      .filter(({ release_date }) => releasedWithin(release_date, from, to))
      .map(({ id, release_date }) => [id, release_date]),
  );
  const releases = albums.flatMap(({ first, ...album }) => {
    const released = releaseDates.get(album._id);
    return released === undefined
      ? []
      : [
          {
            ...album,
            released,
            delay: releaseDelay(released, dayIn(timezone, first), historyStart),
          },
        ];
  });

  const listed = rankedAsTops(user, releases).slice(
    0,
    limit ?? releases.length,
  );
  const details = await albumsShown(listed.map(({ _id }) => _id));
  return {
    count: releases.length,
    items: listed.flatMap(({ _id, ...release }) => {
      const album = details.get(_id);
      return album ? [{ id: _id, ...release, ...album }] : [];
    }),
  };
};
