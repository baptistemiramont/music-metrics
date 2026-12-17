import { readFile, unlink } from "fs/promises";

import { z } from "zod";

import {
  addTrackIdsToUser,
  getCloseTrackId,
  getPrimaryIds,
  getTracks as getStoredTracks,
  storeFirstListenedAtIfLess,
} from "../../database";
import {
  getAccountDataPeriods,
  setImporterStateCurrent,
} from "../../database/queries/importer";
import { Infos } from "../../database/schemas/info";
import { SpotifyTrack, Track } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import {
  getTracksAlbumsArtists,
  storeTrackAlbumArtist,
} from "../../spotify/dbTools";
import { SpotifyAPI } from "../apis/spotifyApi";
import { getLocalPlaysOfExtendedHistory, isLocalUri } from "../localFiles";
import { logger } from "../logger";
import { retryPromise } from "../retry";
import { Unpack } from "../types";
import { compact, minOfArray } from "../arrays";
import { getFromCacheString, setToCacheString } from "./cache";
import { storeLocalPlays } from "./localPlays";
import { isWithinPeriods } from "./period";
import { waitForQuota } from "./quota";
import { FullPrivacyImporterState, HistoryImporter } from "./types";

const fullPrivacyFileSchema = z.array(
  z.object({
    ts: z.string(),
    ms_played: z.number(),
    spotify_track_uri: z.string().nullable(),
    master_metadata_track_name: z.string().nullable(),
    master_metadata_album_artist_name: z.string().nullable(),
  }),
);

export type FullPrivacyItem = Unpack<z.infer<typeof fullPrivacyFileSchema>>;

// What a listen takes of its track, returned by Spotify or already stored.
type ListenedTrack = Pick<
  Infos,
  "id" | "albumId" | "artistIds" | "durationMs"
> & { name: string };

interface Listen {
  track: ListenedTrack;
  played_at: string;
}

const addListens = (
  listens: Listen[],
  track: ListenedTrack,
  playedAts: string[],
) => {
  for (const playedAt of playedAts) {
    listens.push({ track, played_at: playedAt });
  }
};

const fromSpotify = (track: SpotifyTrack): ListenedTrack => ({
  id: track.id,
  name: track.name,
  albumId: track.album.id,
  artistIds: track.artists.map((artist) => artist.id),
  durationMs: track.duration_ms,
});

const fromStored = (track: Track): ListenedTrack => ({
  id: track.id,
  name: track.name,
  albumId: track.album,
  artistIds: Array.from(track.artists),
  durationMs: track.duration_ms,
});

export class FullPrivacyImporter implements HistoryImporter<"full-privacy"> {
  private id: string;

  private user: User;

  private userId: string;

  private elements: FullPrivacyItem[] | null;

  private currentItem: number;

  private spotifyApi: SpotifyAPI;

  constructor(user: User) {
    this.id = "";
    this.user = user;
    this.userId = user._id.toString();
    this.elements = null;
    this.currentItem = 0;
    this.spotifyApi = new SpotifyAPI(this.userId);
  }

  static idFromSpotifyURI = (uri: string) => uri.split(":")[2];

  search = async (spotifyIds: string[]) => {
    if (spotifyIds.length === 0) {
      return [];
    }
    const res = await retryPromise(
      () => waitForQuota(() => this.spotifyApi.getTracks(spotifyIds)),
      10,
      30,
    );
    return res;
  };

  // As soon as Spotify returns them: a listen then needs no more than the ids
  // of its track, which a stored track gives as well.
  storeTracks = async (spotifyTracks: SpotifyTrack[]) => {
    const { tracks, albums, artists } = await getTracksAlbumsArtists(
      this.userId,
      spotifyTracks,
    );
    await storeTrackAlbumArtist({ tracks, albums, artists });
  };

  storeListens = async (items: Listen[]) => {
    // Stored by now, whether found in the database, the cache or on Spotify:
    // a version merged into another song counts under its primary version.
    const primaryIds = await getPrimaryIds([
      ...new Set(items.map((item) => item.track.id)),
    ]);
    const finalInfos: Omit<Infos, "owner">[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]!;
      const date = new Date(item.played_at);
      const id = primaryIds.get(item.track.id) ?? item.track.id;
      const duplicate = await getCloseTrackId(
        this.userId.toString(),
        id,
        date,
        60,
      );
      const currentImportDuplicate = finalInfos.find(
        (e) =>
          e.id === id &&
          Math.abs(e.played_at.getTime() - date.getTime()) <= 60 * 1000,
      );
      if (duplicate.length > 0 || currentImportDuplicate) {
        logger.info(`${item.track.name} was duplicate`);
        continue;
      }
      const [primaryArtistId] = item.track.artistIds;
      if (!primaryArtistId) {
        continue;
      }
      finalInfos.push({
        played_at: date,
        id,
        primaryArtistId,
        albumId: item.track.albumId,
        artistIds: item.track.artistIds,
        durationMs: item.track.durationMs,
      });
    }
    await setImporterStateCurrent(this.id, this.currentItem + 1);
    await addTrackIdsToUser(this.userId.toString(), finalInfos);
    const min = minOfArray(finalInfos, (info) => info.played_at.getTime());
    if (min) {
      const minInfo = finalInfos[min.minIndex];
      if (minInfo) {
        await storeFirstListenedAtIfLess(this.userId, minInfo.played_at);
      }
    }
  };

  initWithJSONContent = async (content: any[]) => {
    const value = fullPrivacyFileSchema.safeParse(content);
    if (value.success) {
      this.elements = value.data;
      return content;
    }
    logger.error(
      "If you submitted the right files and this error comes up, please open an issue with the following logs at https://github.com/Yooooomi/your_spotify",
      JSON.stringify(value.error.issues, null, " "),
    );
    return null;
  };

  initWithFiles = async (filePaths: string[]) => {
    const files = await Promise.all(filePaths.map((f) => readFile(f)));
    const filesContent = files.map((f) => JSON.parse(f.toString()));

    const totalContent = filesContent.reduce<FullPrivacyItem[]>((acc, curr) => {
      acc.push(...curr);
      return acc;
    }, []);

    if (!(await this.initWithJSONContent(totalContent))) {
      return false;
    }

    return true;
  };

  init = async (
    existingState: FullPrivacyImporterState | null,
    filePaths: string[],
  ) => {
    try {
      this.currentItem = existingState?.current ?? 0;
      const success = await this.initWithFiles(filePaths);
      if (success) {
        return { total: this.elements!.length };
      }
    } catch (e) {
      logger.error(e);
    }
    return null;
  };

  resolvePendingListens = async (
    idsToSearch: Record<string, string[]>,
    items: Listen[],
    force = false,
  ) => {
    const ids = Object.keys(idsToSearch);
    if (ids.length < 45 && !force) {
      return idsToSearch;
    }
    // Stored by an earlier import or by the polling, a track costs no request.
    const storedTracks: Track[] = await getStoredTracks(ids);
    const storedIds = new Set(storedTracks.map((track) => track.id));
    for (const track of storedTracks) {
      addListens(items, fromStored(track), idsToSearch[track.id] ?? []);
    }
    const missingIds = ids.filter((id) => !storedIds.has(id));
    logger.info(
      `${storedTracks.length} tracks already stored, ${missingIds.length} asked to Spotify`,
    );
    const searchedItems = await this.search(missingIds);
    await waitForQuota(() => this.storeTracks(compact(searchedItems)));
    for (const [index, searchedItem] of searchedItems.entries()) {
      const id = missingIds[index];
      if (!id) {
        continue;
      }
      if (searchedItem === undefined) {
        setToCacheString(this.userId.toString(), id, { exists: false });
        continue;
      }
      const playedAt = idsToSearch[searchedItem.id];
      if (!playedAt) {
        logger.error("Cannot add item", searchedItem.id, "no played_at found");
        continue;
      }
      setToCacheString(this.userId.toString(), searchedItem.id, {
        exists: true,
        track: searchedItem,
      });
      addListens(items, fromSpotify(searchedItem), playedAt);
      logger.info(
        `Adding ${searchedItem.name} - ${searchedItem.artists[0]?.name} from data`,
      );
    }
    idsToSearch = {};
    return idsToSearch;
  };

  run = async (id: string) => {
    this.id = id;
    let items: Listen[] = [];
    // Id of song to played_at
    let idsToSearch: Record<string, string[]> = {};
    if (!this.elements) {
      return false;
    }
    const accountData = await getAccountDataPeriods(this.userId);
    if (accountData.periods.length > 0) {
      logger.info(
        `Leaving out the listens of ${accountData.periods.length} account data imports`,
      );
    }
    if (accountData.withoutPeriod > 0) {
      // Finished before their period was kept: their files are gone.
      logger.warn(
        `${accountData.withoutPeriod} account data imports kept no period: the listens they share with this history may count twice`,
      );
    }
    for (let i = this.currentItem; i < this.elements.length; i += 1) {
      this.currentItem = i;
      logger.info(`Importing... (${i}/${this.elements.length})`);
      const content = this.elements[i]!;
      if (isLocalUri(content.spotify_track_uri)) {
        // Spotify does not know a local file: its URI names it instead of an
        // id, and its plays are stored once the tracks are.
        continue;
      }
      if (
        !content.spotify_track_uri ||
        !content.master_metadata_track_name ||
        !content.master_metadata_album_artist_name
      ) {
        continue;
      }
      if (content.ms_played < 30 * 1000) {
        // If track was played for less than 30 seconds
        logger.info(
          `Track ${content.master_metadata_track_name} - ${
            content.master_metadata_album_artist_name
          } was passed, only listened for ${Math.floor(
            content.ms_played / 1000,
          )} seconds`,
        );
        continue;
      }
      if (isWithinPeriods(accountData.periods, new Date(content.ts))) {
        // Already imported from the account data (see PrivacyImporterState).
        continue;
      }
      const spotifyId = FullPrivacyImporter.idFromSpotifyURI(
        content.spotify_track_uri,
      );
      if (!spotifyId) {
        logger.warn(
          `Could not get spotify id from uri: ${content.spotify_track_uri}`,
        );
        continue;
      }
      const item = getFromCacheString(this.userId.toString(), spotifyId);
      if (!item) {
        const arrayOfPlayedAt = idsToSearch[spotifyId] ?? [];
        arrayOfPlayedAt.push(content.ts);
        idsToSearch[spotifyId] = arrayOfPlayedAt;
        idsToSearch = await this.resolvePendingListens(idsToSearch, items);
      } else if (item.exists) {
        items.push({ track: fromSpotify(item.track), played_at: content.ts });
      }
      if (items.length >= 20) {
        await this.storeListens(items);
        items = [];
      }
    }
    await this.resolvePendingListens(idsToSearch, items, true);
    if (items.length > 0) {
      await this.storeListens(items);
      items = [];
    }
    // Once the tracks are stored, for the local files to join the artists and
    // the albums they brought.
    await storeLocalPlays(
      this.user,
      getLocalPlaysOfExtendedHistory(this.elements),
    );
    return true;
  };

  cleanup = async (filePaths: string[]) => {
    await Promise.all(filePaths.map((f) => unlink(f)));
  };
}
