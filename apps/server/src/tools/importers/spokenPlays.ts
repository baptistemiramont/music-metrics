import { SpokenKind } from "@music-metrics/contract";
import { z } from "zod";

import {
  addSpokenPlays,
  awaitCovers,
  correctSpokenPlays,
  getEverySpokenPlay,
} from "../../database/queries/spoken";
import { MIN_PLAYED_MS } from "../localFiles";
import { logger } from "../logger";

const MINUTE_MS = 60 * 1000;

// A play of an episode or of a chapter, as an export gives it.
export interface ImportedSpokenPlay {
  kind: SpokenKind;
  title: string;
  part: string;
  playedAt: Date;
  playedMs: number;
  // Told by the extended streaming history alone, whose names and times are
  // then the right ones
  spotifyId?: string;
}

// What a line of the extended streaming history tells of a podcast or of an
// audiobook, null for a song.
export const spokenLineSchema = z.object({
  episode_name: z.string().nullish(),
  episode_show_name: z.string().nullish(),
  spotify_episode_uri: z.string().nullish(),
  audiobook_title: z.string().nullish(),
  audiobook_uri: z.string().nullish(),
  audiobook_chapter_title: z.string().nullish(),
});

type SpokenLine = z.infer<typeof spokenLineSchema> & {
  ts: string;
  ms_played: number;
};

const idOf = (uri: string | null | undefined) => uri?.split(":")[2];

// The play of a podcast or of an audiobook a line of the extended history
// holds, none for a song, a short play or one Spotify lost the names of.
export function spokenPlayOf(line: SpokenLine): ImportedSpokenPlay | undefined {
  const { audiobook_title: book, audiobook_chapter_title: chapter } = line;
  const { episode_show_name: podcast, episode_name: episode } = line;
  if (line.ms_played < MIN_PLAYED_MS) {
    return undefined;
  }
  const play = { playedAt: new Date(line.ts), playedMs: line.ms_played };
  if (book && chapter) {
    const spotifyId = idOf(line.audiobook_uri);
    return {
      ...play,
      kind: "audiobook",
      title: book,
      part: chapter,
      spotifyId,
    };
  }
  if (podcast && episode) {
    const spotifyId = idOf(line.spotify_episode_uri);
    return {
      ...play,
      kind: "podcast",
      title: podcast,
      part: episode,
      spotifyId,
    };
  }
  return undefined;
}

const played = { endTime: z.string(), msPlayed: z.number() };
const timesOf = (line: { endTime: string; msPlayed: number }) => ({
  // In UTC, which it does not say
  playedAt: new Date(`${line.endTime}Z`),
  playedMs: line.msPlayed,
});
const accountPodcasts = z.array(
  z.object({ ...played, podcastName: z.string(), episodeName: z.string() }),
);
const accountAudiobooks = z.array(
  z.object({ ...played, audiobookName: z.string(), chapterName: z.string() }),
);

// The plays of a file of the account data, undefined for a file of anything
// but podcasts or audiobooks.
export function readSpokenFile(
  content: unknown,
): ImportedSpokenPlay[] | undefined {
  const podcasts = accountPodcasts.safeParse(content);
  const audiobooks = accountAudiobooks.safeParse(content);
  const plays: ImportedSpokenPlay[] | undefined =
    podcasts.data?.map((line) => ({
      ...timesOf(line),
      kind: "podcast",
      title: line.podcastName,
      part: line.episodeName,
    })) ??
    audiobooks.data?.map((line) => ({
      ...timesOf(line),
      kind: "audiobook",
      title: line.audiobookName,
      part: line.chapterName,
    }));
  return plays?.filter(({ playedMs }) => playedMs >= MIN_PLAYED_MS);
}

type Play = Omit<ImportedSpokenPlay, "spotifyId">;

// Two plays of the same episode at the same time are one, listed twice. By
// more than a minute: the account data cuts the seconds of the times, and an
// episode resumed at once seems to overlap the play before.
const isSamePart = (a: Play, b: Play) =>
  a.kind === b.kind && a.title === b.title && a.part === b.part;
const startOf = ({ playedAt, playedMs }: Play) => playedAt.getTime() - playedMs;
const overlaps = (a: Play, b: Play) =>
  isSamePart(a, b) &&
  Math.min(a.playedAt.getTime(), b.playedAt.getTime()) -
    Math.max(startOf(a), startOf(b)) >
    MINUTE_MS;

// Both exports give a play the same length, and the minute it ended.
const keyOf = ({ kind, playedAt, playedMs }: Play) =>
  `${kind} ${Math.floor(playedAt.getTime() / MINUTE_MS)} ${playedMs}`;

// Compares the plays of an export with those stored: the ones to add, and the
// stored ones it corrects, named and timed better by the extended streaming
// history, or shorter than one they overlap.
export function matchSpokenPlays<Stored extends Play>(
  plays: ImportedSpokenPlay[],
  stored: Stored[],
) {
  const storedByKey = new Map(stored.map((play) => [keyOf(play), play]));
  const missing: ImportedSpokenPlay[] = [];
  const corrections = new Map<Stored, ImportedSpokenPlay>();
  // The longest first, for the one kept of those that overlap
  for (const play of [...plays].sort((a, b) => b.playedMs - a.playedMs)) {
    const same = storedByKey.get(keyOf(play));
    const known = same ?? stored.find((other) => overlaps(other, play));
    if (known) {
      const isBetter = same
        ? play.spotifyId !== undefined &&
          !(
            isSamePart(same, play) &&
            same.playedAt.getTime() === play.playedAt.getTime()
          )
        : play.playedMs > known.playedMs;
      if (isBetter && !corrections.has(known)) {
        corrections.set(known, play);
      }
    } else if (!missing.some((other) => overlaps(other, play))) {
      missing.push(play);
    }
  }
  return { missing, corrections };
}

// Stores the plays of the podcasts and of the audiobooks of an export, but
// those stored before, asking Spotify nothing.
export async function storeSpokenPlays(
  userId: string,
  plays: ImportedSpokenPlay[],
) {
  if (plays.length === 0) {
    return;
  }
  const { missing, corrections } = matchSpokenPlays(
    plays,
    await getEverySpokenPlay(userId),
  );
  await correctSpokenPlays(
    [...corrections].map(([{ _id }, play]) => ({ ...play, _id })),
  );
  await addSpokenPlays(userId, missing);
  await awaitCovers(plays);
  logger.info(
    `${plays.length} plays of podcasts and audiobooks read, ${missing.length} added`,
  );
}
