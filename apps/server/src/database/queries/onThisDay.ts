import { Listened } from "@music-metrics/contract";

import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import { dayIn, dayOfListen, statsTimezone } from "./days";
import { notBlacklisted } from "./eras";
import { most, rankedByOf } from "./ranking";
import { songsShown } from "./shown";
import { identifiedMatch } from "./statsTools";

// On this day: today's date in the earlier years of the account, each with
// its listens and the song listened the most that day.

interface DayListened extends Listened {
  _id: string;
}

interface DaySong extends Listened {
  _id: { day: string; song: string };
  first: Date;
}

interface DaysAndSongs {
  days: DayListened[];
  songs: DaySong[];
}

const listened = { listens: { $sum: 1 }, durationMs: { $sum: "$durationMs" } };

export const getOnThisDay = async (user: User, now: Date) => {
  const timezone = statsTimezone(user);
  const today = dayIn(timezone, now);
  const [facets] = await InfosModel.aggregate<DaysAndSongs>([
    notBlacklisted(user),
    { $addFields: { day: dayOfListen(timezone) } },
    // Today's month and day, in an earlier year: a 29 February comes back
    // only on a 29 February
    { $match: { day: { $lt: today, $regex: `-${today.slice(5)}$` } } },
    {
      $facet: {
        days: [{ $group: { _id: "$day", ...listened } }],
        songs: [
          identifiedMatch("id"),
          {
            $group: {
              _id: { day: "$day", song: "$id" },
              ...listened,
              first: { $min: "$played_at" },
            },
          },
          // The song heard first that day leads those tied
          { $sort: { first: 1 } },
        ],
      },
    },
  ]);
  const { days, songs }: DaysAndSongs = facets ?? { days: [], songs: [] };
  const rankedBy = rankedByOf(user);
  const latestFirst = days
    .sort((a, b) => b._id.localeCompare(a._id))
    .map((day) => ({
      day,
      song: most(
        songs.filter(({ _id }) => _id.day === day._id),
        rankedBy,
      ),
    }));
  const details = await songsShown(
    latestFirst.flatMap(({ song }) => (song ? [song._id.song] : [])),
  );

  // A day of unidentified local files only has no song to show
  const years = latestFirst.flatMap(({ day, song }) => {
    const shown = song && details.get(song._id.song);
    return song && shown
      ? [
          {
            day: day._id,
            listens: day.listens,
            durationMs: day.durationMs,
            song: {
              id: song._id.song,
              listens: song.listens,
              durationMs: song.durationMs,
              ...shown,
            },
          },
        ]
      : [];
  });
  return { today, timezone, years };
};
