import { chunk } from "../arrays";

const MINUTE_MS = 60 * 1000;
// The server records a play some seconds after the end the exports give it,
// some up to 15 minutes after.
const RECORDED_LATE_BY_MS = 15 * MINUTE_MS;

export interface ImportedPlay {
  // The primary version played
  songId: string;
  playedAt: Date;
}

export interface StoredListen {
  id: string;
  played_at: Date;
  // Told by the extended streaming history, whose time the listen then has
  playedMs?: number;
}

const minuteOf = (date: Date) => Math.floor(date.getTime() / MINUTE_MS);

// The account data only names the minute a play ended.
export const isToTheMinute = ({ played_at: at, playedMs }: StoredListen) =>
  playedMs === undefined && at.getTime() % MINUTE_MS === 0;

function groupBy<T, K>(items: T[], keyOf: (item: T) => K) {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

// Whether a stored listen of the same song is this play.
function isSamePlay({ playedAt }: ImportedPlay, listen: StoredListen) {
  if (isToTheMinute(listen)) {
    return minuteOf(playedAt) === minuteOf(listen.played_at);
  }
  const lateBy = listen.played_at.getTime() - playedAt.getTime();
  return (
    lateBy > -MINUTE_MS &&
    lateBy < (listen.playedMs === undefined ? RECORDED_LATE_BY_MS : MINUTE_MS)
  );
}

// The plays of an export without those it lists twice: a play less than a
// minute after another of the same song.
export function listedOnce<P extends ImportedPlay>(plays: P[]) {
  const lastOfSong = new Map<string, number>();
  return [...plays]
    .sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime())
    .filter(({ songId, playedAt }) => {
      const last = lastOfSong.get(songId);
      if (last !== undefined && playedAt.getTime() - last < MINUTE_MS) {
        return false;
      }
      lastOfSong.set(songId, playedAt.getTime());
      return true;
    });
}

// Compares the plays of the extended streaming history with the stored
// listens around them, each standing for one play at most. First those of the
// same song, the closest first. Then the listens of the account data, whose
// search may have found another song than the one played: the minute tells
// them. One left in the minute of a play that has its listen is that play,
// stored again under the wrong song: both exports hold every song. listed: the
// plays with those the export lists twice, which the account data may tell a
// minute apart.
export function matchStoredListens<
  P extends ImportedPlay,
  L extends StoredListen,
>(plays: P[], listens: L[], listed: ImportedPlay[] = plays) {
  const listensOfSong = groupBy(listens, ({ id }) => id);
  const pairs = plays.flatMap((play) =>
    (listensOfSong.get(play.songId) ?? [])
      .filter((listen) => isSamePlay(play, listen))
      .map((listen) => ({
        play,
        listen,
        distance: Math.abs(
          listen.played_at.getTime() - play.playedAt.getTime(),
        ),
      })),
  );
  pairs.sort((a, b) => a.distance - b.distance);

  const matched = new Map<P, L>();
  const taken = new Set<L>();
  for (const { play, listen } of pairs) {
    if (!matched.has(play) && !taken.has(listen)) {
      matched.set(play, listen);
      taken.add(listen);
    }
  }

  const leftOfMinute = groupBy(
    listens.filter((listen) => isToTheMinute(listen) && !taken.has(listen)),
    ({ played_at: at }) => minuteOf(at),
  );
  for (const play of plays) {
    const listen = matched.has(play)
      ? undefined
      : leftOfMinute.get(minuteOf(play.playedAt))?.shift();
    if (listen) {
      matched.set(play, listen);
    }
  }

  return {
    missing: plays.filter((play) => !matched.has(play)),
    matched: [...matched].map(([play, listen]) => ({ play, listen })),
    storedTwice: [
      ...new Set(listed.map((play) => minuteOf(play.playedAt))),
    ].flatMap((minute) => leftOfMinute.get(minute) ?? []),
  };
}

// The plays of the account data the extended streaming history already
// stored: they ended in the same minute after as many milliseconds, whatever
// name either export gives the song.
export function storedFromExtendedHistory<
  P extends { playedAt: Date; msPlayed: number },
>(plays: P[], listens: StoredListen[]) {
  const keyOf = (at: Date, ms: number) => `${minuteOf(at)} ${ms}`;
  const left = groupBy(
    listens.filter(({ playedMs }) => playedMs !== undefined),
    ({ played_at: at, playedMs }) => keyOf(at, playedMs!),
  );
  return new Set(
    plays.filter(({ playedAt, msPlayed }) =>
      left.get(keyOf(playedAt, msPlayed))?.pop(),
    ),
  );
}

// Few enough for a single write
export const batchesOf = <T>(items: T[]) => chunk(items, 1000);
