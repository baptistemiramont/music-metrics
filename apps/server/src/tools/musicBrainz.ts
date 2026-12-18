import { wait } from "./retry";

// Spotify gives no genres to the apps in development mode: MusicBrainz's
// community votes for them. Taken from TheTastyHanuta's fork.
// MusicBrainz takes one request a second, from an app that names itself and
// how to reach its authors. The app has no version number to give.
export interface MusicBrainzServer {
  api: string;
  // Waited after each request
  intervalMs: number;
}

export const musicBrainz: MusicBrainzServer = {
  api: "https://musicbrainz.org/ws/2",
  intervalMs: 1100,
};

const USER_AGENT =
  "MusicMetrics ( https://github.com/baptistemiramont/music-metrics )";
const TIMEOUT_MS = 30 * 1000;
const MAX_GENRES = 6;

// MusicBrainz cannot be reached, limits the requests or is down: the ones
// that follow would fail as well, unlike those of the other artists after a
// failure about one of them.
export class MusicBrainzUnavailableError extends Error {}

const unavailable = (why: string) =>
  new MusicBrainzUnavailableError(`MusicBrainz ${why}`);

// What MusicBrainz answers, or null for what it does not know or answers
// unreadably: any such refusal is about the id asked.
async function ask<T>({ api, intervalMs }: MusicBrainzServer, path: string) {
  const response = await fetch(`${api}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: Error) => {
    throw unavailable(`cannot be reached: ${error.message}`);
  });
  await wait(intervalMs);
  if (response.status === 429 || response.status >= 500) {
    throw unavailable(`answered ${response.status}`);
  }
  if (!response.ok) {
    return null;
  }
  return (response.json() as Promise<T>).catch(() => null);
}

interface UrlAnswer {
  relations?: { artist?: { id: string } }[];
}

interface ArtistAnswer {
  genres?: { name: string; count: number }[];
}

// The genres the community of MusicBrainz votes the most for the artist it
// links to this Spotify artist, none when it links none. Its other tags
// ("seen live") are not genres.
export async function genresOnMusicBrainz(
  spotifyId: string,
  server: MusicBrainzServer,
) {
  const link = encodeURIComponent(
    `https://open.spotify.com/artist/${spotifyId}`,
  );
  const url = await ask<UrlAnswer>(
    server,
    `/url?resource=${link}&inc=artist-rels&fmt=json`,
  );
  const id = url?.relations?.find(({ artist }) => artist)?.artist?.id;
  if (!id) {
    return [];
  }
  const artist = await ask<ArtistAnswer>(
    server,
    `/artist/${id}?inc=genres&fmt=json`,
  );
  return (artist?.genres ?? [])
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_GENRES)
    .map(({ name }) => name.toLowerCase());
}
