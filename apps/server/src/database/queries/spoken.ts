import { SpokenKind, SpotifyImage } from "@music-metrics/contract";
import { Types } from "mongoose";

import { SpokenPlayModel, SpokenTitleModel } from "../Models";
import { SpokenPlay, SpokenTitle } from "../schemas/spoken";
import { User } from "../schemas/user";

// The podcasts and the audiobooks, apart from the listens: their plays, which
// only the imports bring, and the covers of their titles.

export type NewSpokenPlay = Omit<SpokenPlay, "owner">;

export const getEverySpokenPlay = (userId: string) =>
  SpokenPlayModel.find({ owner: userId }).lean();

export const addSpokenPlays = (userId: string, plays: NewSpokenPlay[]) =>
  SpokenPlayModel.insertMany(
    plays.map(({ kind, title, part, playedAt, playedMs }) => ({
      owner: new Types.ObjectId(userId),
      kind,
      title,
      part,
      playedAt,
      playedMs,
    })),
  );

export const correctSpokenPlays = async (
  plays: (NewSpokenPlay & { _id: Types.ObjectId })[],
) => {
  if (plays.length > 0) {
    await SpokenPlayModel.bulkWrite(
      plays.map(({ _id, title, part, playedAt, playedMs }) => ({
        updateOne: {
          filter: { _id },
          update: { $set: { title, part, playedAt, playedMs } },
        },
      })),
    );
  }
};

// The covers of these titles are to be asked for, those never asked for yet:
// by the play that ended last, the episode Spotify is the likeliest to still
// have.
export const awaitCovers = async (
  plays: (NewSpokenPlay & { spotifyId?: string })[],
) => {
  const latest = new Map<string, Omit<SpokenTitle, "images">>();
  const byTime = [...plays].sort(
    (a, b) => a.playedAt.getTime() - b.playedAt.getTime(),
  );
  for (const { kind, title: name, spotifyId } of byTime) {
    if (spotifyId) {
      latest.set(`${kind} ${name}`, { kind, name, spotifyId });
    }
  }
  if (latest.size > 0) {
    await SpokenTitleModel.bulkWrite(
      [...latest.values()].map(({ kind, name, spotifyId }) => ({
        updateOne: {
          filter: { kind, name },
          update: {
            $setOnInsert: { spotifyId, images: [], coverAwaited: true },
          },
          upsert: true,
        },
      })),
    );
  }
};

export const getTitleAwaitingCover = (kind: SpokenKind, now: Date) =>
  SpokenTitleModel.findOne({
    kind,
    coverAwaited: true,
    // One Spotify never failed to give has no date
    coverPostponedTo: { $not: { $gt: now } },
  }).lean();

// Asked again from this date, for the other titles to be asked meanwhile.
export const postponeCover = (titleId: Types.ObjectId, until: Date) =>
  SpokenTitleModel.updateOne(
    { _id: titleId },
    { $set: { coverPostponedTo: until } },
  );

// None when Spotify has no cover to give, which is not asked again.
export const storeCover = (titleId: Types.ObjectId, images: SpotifyImage[]) =>
  SpokenTitleModel.updateOne(
    { _id: titleId },
    { $set: { images }, $unset: { coverAwaited: 1, coverPostponedTo: 1 } },
  );

// With the account they belong to, and the titles it alone played.
export const deleteSpokenPlaysOf = async (userId: string) => {
  await SpokenPlayModel.deleteMany({ owner: userId });
  for (const { _id, kind, name } of await SpokenTitleModel.find().lean()) {
    if (!(await SpokenPlayModel.exists({ kind, title: name }))) {
      await SpokenTitleModel.deleteOne({ _id });
    }
  }
};

const ofPeriod = (user: User, kind: SpokenKind, start: Date, end: Date) => ({
  owner: user._id,
  kind,
  playedAt: { $gt: start, $lt: end },
});

const getCovers = async (kind: SpokenKind, names: string[]) => {
  const titles = await SpokenTitleModel.find({
    kind,
    name: { $in: names },
  }).lean();
  return new Map(titles.map(({ name, images }) => [name, images]));
};

interface PlayedTitle {
  _id: string;
  durationMs: number;
  parts: number;
}

// The titles of the period, the longest played first.
const getPlayedTitles = (
  user: User,
  kind: SpokenKind,
  start: Date,
  end: Date,
) =>
  SpokenPlayModel.aggregate<PlayedTitle>([
    { $match: ofPeriod(user, kind, start, end) },
    {
      $group: {
        _id: { title: "$title", part: "$part" },
        durationMs: { $sum: "$playedMs" },
      },
    },
    {
      $group: {
        _id: "$_id.title",
        durationMs: { $sum: "$durationMs" },
        parts: { $sum: 1 },
      },
    },
    { $sort: { durationMs: -1, _id: 1 } },
  ]);

export const getSpokenSummary = async (
  user: User,
  kind: SpokenKind,
  start: Date,
  end: Date,
) => {
  const [titles, last] = await Promise.all([
    getPlayedTitles(user, kind, start, end),
    SpokenPlayModel.findOne({ owner: user._id, kind })
      .sort({ playedAt: -1 })
      .lean(),
  ]);
  return {
    durationMs: titles.reduce((sum, { durationMs }) => sum + durationMs, 0),
    titles: titles.length,
    parts: titles.reduce((sum, { parts }) => sum + parts, 0),
    lastPlayedAt: last?.playedAt ?? null,
  };
};

export const getSpokenTitles = async (
  user: User,
  kind: SpokenKind,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const titles = await getPlayedTitles(user, kind, start, end);
  const listed = titles.slice(0, limit);
  const covers = await getCovers(
    kind,
    listed.map(({ _id }) => _id),
  );
  return {
    count: titles.length,
    items: listed.map(({ _id: name, durationMs, parts }) => ({
      name,
      images: covers.get(name) ?? [],
      durationMs,
      parts,
    })),
  };
};

// The plays of the period, the latest first.
export const getSpokenPlays = async (
  user: User,
  kind: SpokenKind,
  start: Date,
  end: Date,
  limit?: number,
) => {
  const match = ofPeriod(user, kind, start, end);
  const [count, plays] = await Promise.all([
    SpokenPlayModel.countDocuments(match),
    // No limit is 0 for MongoDB
    SpokenPlayModel.find(match)
      .sort({ playedAt: -1 })
      .limit(limit ?? 0)
      .lean(),
  ]);
  const covers = await getCovers(kind, [
    ...new Set(plays.map(({ title }) => title)),
  ]);
  return {
    count,
    items: plays.map(({ _id, title, part, playedAt, playedMs }) => ({
      _id,
      title,
      part,
      images: covers.get(title) ?? [],
      playedAt,
      playedMs,
    })),
  };
};
