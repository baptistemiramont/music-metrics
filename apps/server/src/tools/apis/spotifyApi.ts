import { SpotifyImage, SpotifyMe } from "@music-metrics/contract";
import { Types } from "mongoose";

import { getUserFromField, storeInUser } from "../../database";
import { SpotifyAlbum } from "../../database/schemas/album";
import { SpotifyArtist } from "../../database/schemas/artist";
import { SpotifyTrack } from "../../database/schemas/track";
import { MusicMetricsError } from "../errors/error";
import { logger } from "../logger";
import { chunk } from "../arrays";
import { spotifyProvider } from "../oauth/Provider";
import { HeldBackError } from "./heldBack";
import { HttpError } from "./queueHttpClient";

export const SEVERAL_TRACKS_MAX = 50;
const TRACKLIST_PAGE_MAX = 50;

// What Spotify answers to an id or an endpoint it does not serve, unlike a
// failure that asking again later can get through
const REFUSAL_STATUSES = [400, 403, 404];
const isRefusal = (error: unknown): error is HttpError =>
  error instanceof HttpError && REFUSAL_STATUSES.includes(error.status);

// What Spotify answers to an id it does not have, unlike an access it refuses,
// an account's or an endpoint's: that tells nothing about the id
const isMissing = (error: unknown) =>
  isRefusal(error) &&
  error.status !== 403 &&
  !error.body.includes("invalid_grant");

// The player of Spotify refuses a play with a reason the client tells apart,
// such as no active device or no premium account.
class PlayerRefusedError extends MusicMetricsError {
  type = "MALFORMED" as const;

  constructor(reason: string, options: ErrorOptions) {
    super(`The player of Spotify refused: ${reason}`, options);
    this.code = reason;
  }
}

// A refusal of the player as the reason Spotify gives, else the error itself.
export function playerRefusalOf(error: unknown) {
  if (!isRefusal(error)) {
    return error;
  }
  try {
    const reason = JSON.parse(error.body)?.error?.reason;
    return typeof reason === "string"
      ? new PlayerRefusedError(reason, { cause: error })
      : error;
  } catch {
    return error;
  }
}

interface SpotifyPlaylist {
  id: string;
  name: string;
  images: SpotifyImage[] | null;
  owner: { id: string };
}

interface WithCovers {
  images?: SpotifyImage[];
}

export class SpotifyAPI {
  // A paced client, an import's or the ISRC lookups', waits its turn in the
  // request budget before each of its requests, as the quota is the
  // application's and not the account's. Once its stop
  // signal aborts, a paused import's, it sends none and throws the reason.
  constructor(
    private readonly userId: string,
    private readonly pace?: (stop?: AbortSignal) => Promise<void>,
    private readonly stop?: AbortSignal,
  ) {}

  // Before each request: its turn for a paced client, then a fresh token.
  private async checkToken() {
    this.stop?.throwIfAborted();
    await this.pace?.(this.stop);
    this.stop?.throwIfAborted();
    const user = await getUserFromField(
      "_id",
      new Types.ObjectId(this.userId),
      true,
    );
    let access: string | null | undefined = user?.accessToken;
    if (!user) {
      throw new Error("User not found");
    }
    if (!user.spotifyId) {
      throw new Error("User has no spotify id");
    }
    // Refresh the token if it expires in less than two minutes (1000ms * 120)
    if (Date.now() > user.expiresIn - 1000 * 120) {
      const token = user.refreshToken;
      if (!token) {
        throw new Error("User has no refresh token");
      }
      const infos = await spotifyProvider.refresh(token);

      await storeInUser("_id", user._id, infos);
      logger.info(`Refreshed token for ${user.username}`);
      access = infos.accessToken;
    }
    if (access) {
      return spotifyProvider.getHttpClient(access);
    } else {
      throw new Error("Could not get any access token");
    }
  }

  public async raw(url: string) {
    const client = await this.checkToken();
    return client.get(url);
  }

  public async playTrack(trackUri: string) {
    const client = await this.checkToken();
    return client
      .put("/me/player/play", { data: { uris: [trackUri] } })
      .catch((error) => {
        throw playerRefusalOf(error);
      });
  }

  public async me() {
    const client = await this.checkToken();
    const res = await client.get("/me", { priority: "high" });
    return res.data as SpotifyMe;
  }

  public async playlists() {
    const items: SpotifyPlaylist[] = [];

    let nextUrl = "/me/playlists?limit=50";
    while (nextUrl) {
      const thisUrl = nextUrl;

      const client = await this.checkToken();
      const res = await client.get(thisUrl);
      nextUrl = res.data.next;
      items.push(...res.data.items);
    }
    return items;
  }

  private async handleAddIdsToPlaylist(id: string, ids: string[]) {
    const chunks = chunk(ids, 100);
    for (let i = 0; i < chunks.length; i += 1) {
      const chk = chunks[i]!;

      const client = await this.checkToken();
      await client.post(`/playlists/${id}/items`, {
        data: { uris: chk.map((trackId) => `spotify:track:${trackId}`) },
      });
    }
  }

  public async addToPlaylist(id: string, ids: string[]) {
    await this.checkToken();
    return this.handleAddIdsToPlaylist(id, ids);
  }

  public async createPlaylist(name: string, ids: string[]) {
    const client = await this.checkToken();
    const { data } = await client.post(`/me/playlists`, {
      data: { name, public: false, collaborative: false, description: "" },
    });
    return this.handleAddIdsToPlaylist(data.id, ids);
  }

  async getTrack(id: string) {
    try {
      const client = await this.checkToken();
      const res = await client.get(`/tracks/${id}`);
      return res.data as SpotifyTrack;
    } catch (error) {
      if (error instanceof HeldBackError) {
        throw error;
      }
      return undefined;
    }
  }

  async getTracks(spotifyIds: string[]) {
    const tracks: (SpotifyTrack | undefined)[] = [];
    for (const id of spotifyIds) {
      const track = await this.getTrack(id);
      tracks.push(track);
    }
    return tracks;
  }

  // Up to 50 tracks for a single request: Spotify restored this endpoint to
  // personal apps in December 2026. Should it refuse it again, or refuse an id
  // of the batch, the tracks are asked one by one. A track Spotify does not
  // have is undefined; any other failure, an outage of Spotify for one, is
  // thrown, so that the tracks are asked again later rather than counted as
  // missing.
  async getSeveralTracks(spotifyIds: string[]) {
    const tracks: (SpotifyTrack | undefined)[] = [];
    for (const ids of chunk(spotifyIds, SEVERAL_TRACKS_MAX)) {
      try {
        const client = await this.checkToken();
        const res = await client.get(`/tracks?ids=${ids.join(",")}`);
        const found = (res.data as { tracks: (SpotifyTrack | null)[] }).tracks;
        tracks.push(...ids.map((_, index) => found[index] ?? undefined));
      } catch (error) {
        if (!isRefusal(error)) {
          throw error;
        }
        logger.warn(
          `Spotify refused ${ids.length} tracks at once (${error.status}), asking them one by one`,
        );
        for (const id of ids) {
          tracks.push(await this.getTrackIfAny(id));
        }
      }
    }
    return tracks;
  }

  private getTrackIfAny(id: string) {
    return this.getIfAny<SpotifyTrack>(`/tracks/${id}`);
  }

  // What Spotify has at this path, undefined when it has nothing there. Any
  // other failure is thrown, to ask again later.
  private async getIfAny<T>(path: string) {
    try {
      const client = await this.checkToken();
      const res = await client.get(path);
      return res.data as T;
    } catch (error) {
      if (isMissing(error)) {
        return undefined;
      }
      throw error;
    }
  }

  async getAlbum(id: string) {
    try {
      const client = await this.checkToken();
      const res = await client.get(`/albums/${id}`);
      return res.data as SpotifyAlbum;
    } catch (error) {
      if (error instanceof HeldBackError) {
        throw error;
      }
      return undefined;
    }
  }

  // The ids of the versions on the tracklist of an album, in its order, none
  // for an album Spotify no longer serves. Any other failure is thrown, for the
  // tracklist to be asked again later rather than kept short.
  async getAlbumVersionIds(albumId: string) {
    const ids: string[] = [];
    let total = 0;
    do {
      const client = await this.checkToken();
      const res = await client
        .get(
          `/albums/${albumId}/tracks?limit=${TRACKLIST_PAGE_MAX}&offset=${ids.length}`,
        )
        .catch((error: unknown) => {
          if (error instanceof HttpError && error.status === 404) {
            return { data: { items: [], total: 0 } };
          }
          throw error;
        });
      const page = res.data as { items: { id: string }[]; total: number };
      if (page.items.length === 0) {
        break;
      }
      ids.push(...page.items.map(({ id }) => id));
      total = page.total;
    } while (ids.length < total);
    return ids;
  }

  async getAlbums(spotifyIds: string[]) {
    const albums: (SpotifyAlbum | undefined)[] = [];
    for (const id of spotifyIds) {
      const album = await this.getAlbum(id);
      albums.push(album);
    }
    return albums;
  }

  // An artist Spotify fails to give is taken for one it does not have, but
  // for a spent quota, a used-up request budget or a stopped client.
  async getArtist(id: string) {
    try {
      const client = await this.checkToken();
      const res = await client.get(`/artists/${id}`);
      return res.data as SpotifyArtist;
    } catch (error) {
      if (error instanceof HeldBackError || this.stop?.aborted) {
        throw error;
      }
      return undefined;
    }
  }

  // An artist Spotify does not have is undefined, any other failure is thrown,
  // for the artist to be asked again later.
  getArtistIfAny(id: string) {
    return this.getIfAny<SpotifyArtist>(`/artists/${id}`);
  }

  // The covers of the podcast of an episode, undefined for an episode Spotify
  // does not have.
  async getEpisodeCovers(id: string) {
    const episode = await this.getIfAny<{ show?: WithCovers }>(
      `/episodes/${id}`,
    );
    return episode?.show?.images;
  }

  // Undefined too for an audiobook Spotify does not sell in the country of the
  // account.
  async getAudiobookCovers(id: string) {
    return (await this.getIfAny<WithCovers>(`/audiobooks/${id}`))?.images;
  }

  async getArtists(spotifyIds: string[]) {
    const artists: (SpotifyArtist | undefined)[] = [];
    for (const id of spotifyIds) {
      const artist = await this.getArtist(id);
      artists.push(artist);
    }
    return artists;
  }

  public async search(track: string, artist: string) {
    return (await this.searchTracks(track, artist)).at(0);
  }

  // Every track the search gives, the best match first.
  async searchTracks(track: string, artist: string): Promise<SpotifyTrack[]> {
    try {
      const client = await this.checkToken();
      const limitedTrack = track.slice(0, 100);
      const limitedArtist = artist.slice(0, 100);
      const res = await client.get(
        `/search?q=track:${encodeURIComponent(
          limitedTrack,
        )}+artist:${encodeURIComponent(limitedArtist)}&type=track&limit=10`,
      );
      return res.data.tracks.items;
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.status === 404) {
          return [];
        }
      }
      throw e;
    }
  }
}
