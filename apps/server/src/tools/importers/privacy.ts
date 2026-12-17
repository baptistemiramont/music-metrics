import { readFile, unlink } from "fs/promises";

import { z } from "zod";

import { setUserBannedArtists } from "../../database";
import {
  setImporterStateCurrent,
  setImporterStatePeriod,
} from "../../database/queries/importer";
import { RecentlyPlayedTrack } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import {
  getTracksAlbumsArtists,
  storeTrackAlbumArtist,
} from "../../spotify/dbTools";
import { SpotifyAPI } from "../apis/spotifyApi";
import {
  LibraryFile,
  libraryFileSchema,
  readBannedArtists,
} from "../bannedArtists";
import {
  getLocalPlays,
  isUntitled,
  LocalFile,
  MIN_PLAYED_MS,
  PlaylistFile,
  playlistFileSchema,
  readLocalFiles,
} from "../localFiles";
import { logger } from "../logger";
import { retryPromise } from "../retry";
import { beforeParenthesis, removeDiacritics } from "./searchTerms";
import { Unpack } from "../types";
import { getFromCache, setToCache, SpotifyTrackCacheItem } from "./cache";
import { fromSpotify, storeListens } from "./listens";
import { storeLocalPlays } from "./localPlays";
import { periodOfAccountData } from "./period";
import { waitForQuota } from "./quota";
import { HistoryImporter, PrivacyImporterState } from "./types";

const privacyFileSchema = z.array(
  z.object({
    endTime: z.string(),
    artistName: z.string(),
    trackName: z.string(),
    msPlayed: z.number(),
  }),
);

export type PrivacyItem = Unpack<z.infer<typeof privacyFileSchema>>;

export class PrivacyImporter implements HistoryImporter<"privacy"> {
  private id: string;

  private user: User;

  private userId: string;

  // Of the playlists given along the history.
  private localFiles: LocalFile[];

  private elements: PrivacyItem[] | null;

  private currentItem: number;

  private spotifyApi: SpotifyAPI;

  constructor(user: User) {
    this.id = "";
    this.user = user;
    this.userId = user._id.toString();
    this.localFiles = [];
    this.elements = null;
    this.currentItem = 0;
    this.spotifyApi = new SpotifyAPI(this.userId);
  }

  search = async (track: string, artist: string) => {
    const res = await retryPromise(
      () => waitForQuota(() => this.spotifyApi.search(track, artist)),
      10,
      30,
    );
    return res;
  };

  // The import moves on once the batch is stored: stopped in between, it
  // stores the batch again, and its listens are then left out as duplicates.
  storeItems = async (userId: string, items: RecentlyPlayedTrack[]) => {
    const { tracks, albums, artists, primaryIdOf } =
      await getTracksAlbumsArtists(
        userId,
        items.map((it) => it.track),
      );
    await storeTrackAlbumArtist({ tracks, albums, artists });
    // Under the song its ISRC names, even for a version stored before its ISRC
    // was known, which the database does not merge yet.
    await storeListens(
      this.userId,
      items.map((item) => ({
        track: { ...fromSpotify(item.track), id: primaryIdOf(item.track.id) },
        // The minute of the account data is in UTC, which it does not say.
        playedAt: new Date(`${item.played_at}Z`),
      })),
    );
    await setImporterStateCurrent(this.id, this.currentItem + 1);
  };

  initWithJSONContent = async (content: any[]) => {
    const value = privacyFileSchema.safeParse(content);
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

    const playlists: PlaylistFile[] = [];
    const libraries: LibraryFile[] = [];
    const totalContent: PrivacyItem[] = [];
    for (const content of filesContent) {
      const playlistFile = playlistFileSchema.safeParse(content);
      const libraryFile = libraryFileSchema.safeParse(content);
      if (playlistFile.success) {
        playlists.push(playlistFile.data);
      } else if (libraryFile.success) {
        libraries.push(libraryFile.data);
      } else if (Array.isArray(content)) {
        totalContent.push(...content);
      } else {
        // Asked for along the history, a file read wrong must not stop it.
        logger.warn("A file of the account data was not recognized, left out");
      }
    }
    this.localFiles = readLocalFiles(playlists);

    if (!(await this.initWithJSONContent(totalContent))) {
      return false;
    }

    // Now rather than after the history, whose search can last hours. Without a
    // library, the artists banned before stay so.
    if (libraries.length > 0) {
      await setUserBannedArtists(this.userId, readBannedArtists(libraries));
    }

    return true;
  };

  init = async (
    existingState: PrivacyImporterState | null,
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

  trySearching = async (
    artistName: string,
    trackName: string,
  ): Promise<SpotifyTrackCacheItem> => {
    let found = await this.search(
      removeDiacritics(trackName),
      removeDiacritics(artistName),
    );
    if (!found) {
      found = await this.search(
        removeDiacritics(beforeParenthesis(trackName)),
        removeDiacritics(beforeParenthesis(artistName)),
      );
    }
    if (!found) {
      return { exists: false };
    }
    return { exists: true, track: found };
  };

  run = async (id: string) => {
    this.id = id;
    let items: RecentlyPlayedTrack[] = [];
    if (!this.elements) {
      return false;
    }
    // On every run, so that an import started before the period was kept gets
    // it when it resumes.
    const period = periodOfAccountData(
      this.elements.map((element) => element.endTime),
    );
    if (period) {
      await setImporterStatePeriod(id, period);
    }
    for (let i = this.currentItem; i < this.elements.length; i += 1) {
      this.currentItem = i;
      const content = this.elements[i]!;
      if (isUntitled(content)) {
        // Looked up by name, it would be taken for a track that bears it.
        continue;
      }
      if (content.msPlayed < MIN_PLAYED_MS) {
        logger.info(
          `Track ${content.trackName} - ${
            content.artistName
          } was passed, only listened for ${Math.floor(
            content.msPlayed / 1000,
          )} seconds`,
        );
        continue;
      }
      let item = getFromCache(
        this.userId.toString(),
        content.trackName,
        content.artistName,
      );
      if (!item) {
        item = await this.trySearching(content.artistName, content.trackName);
        setToCache(
          this.userId.toString(),
          content.trackName,
          content.artistName,
          item,
        );
        if (!item.exists) {
          logger.warn(
            `${content.trackName} by ${content.artistName} was not found by search`,
          );
          continue;
        }
      }
      if (!item.exists) {
        continue;
      }
      logger.info(
        `Adding ${item.track.name} - ${item.track.artists[0]?.name} from data (${i}/${this.elements.length})`,
      );
      items.push({ track: item.track, played_at: content.endTime });
      if (items.length >= 20) {
        await waitForQuota(() => this.storeItems(this.userId, items));
        items = [];
      }
    }
    if (items.length > 0) {
      await waitForQuota(() => this.storeItems(this.userId, items));
      items = [];
    }
    // Once the titled plays are stored, for the local files to join the artists
    // and the albums they brought.
    await storeLocalPlays(
      this.user,
      getLocalPlays(this.elements, this.localFiles),
    );
    return true;
  };

  cleanup = async (filePaths: string[]) => {
    await Promise.all(filePaths.map((f) => unlink(f)));
  };
}
