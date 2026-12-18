import { readFile } from "fs/promises";

import { z } from "zod";

import { setUserBannedArtists } from "../../database";
import { setImporterStatePeriod } from "../../database/queries/importer";
import { SpotifyTrack } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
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
import { beforeParenthesis, removeDiacritics } from "./searchTerms";
import { Unpack } from "../types";
import { getFromCache, setToCache, SpotifyTrackCacheItem } from "./cache";
import { fromSpotify } from "./listens";
import { storeLocalPlays } from "./localPlays";
import { periodOfAccountData } from "./period";
import { ImportClient, SpotifyExportImporter } from "./spotifyExport";

const privacyFileSchema = z.array(
  z.object({
    endTime: z.string(),
    artistName: z.string(),
    trackName: z.string(),
    msPlayed: z.number(),
  }),
);

export type PrivacyItem = Unpack<z.infer<typeof privacyFileSchema>>;

// Looked up by name, an untitled play would be taken for a version that bears
// its placeholder title, and a short one does not count.
const isLeftOut = (content: PrivacyItem) =>
  isUntitled(content) || content.msPlayed < MIN_PLAYED_MS;

// The songs to search for, once each.
const countSearched = (contents: PrivacyItem[]) =>
  new Set(
    contents.map(({ trackName, artistName }) =>
      JSON.stringify([trackName, artistName]),
    ),
  ).size;

// A listen of the account data, with the track the search found for it.
interface FoundListen {
  track: SpotifyTrack;
  playedAt: Date;
}

export class PrivacyImporter extends SpotifyExportImporter<
  "privacy",
  PrivacyItem
> {
  // Of the playlists given along the history.
  private localFiles: LocalFile[] = [];

  constructor(user: User, client?: ImportClient) {
    super(user, privacyFileSchema, client);
  }

  search = (track: string, artist: string) =>
    this.askSpotify((api) => api.search(track, artist));

  private storeFound = async (found: FoundListen[]) => {
    const primaryIdOf = await this.storeTracks(found.map(({ track }) => track));
    // Under the song its ISRC names, even for a version stored before its ISRC
    // was known, which the database does not merge yet.
    await this.storeBatch(
      found.map(({ track, playedAt }) => ({
        track: { ...fromSpotify(track), id: primaryIdOf(track.id) },
        playedAt,
      })),
    );
  };

  protected initWithFiles = async (filePaths: string[]) => {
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

    if (!this.initWithJSONContent(totalContent)) {
      return false;
    }

    // Now rather than after the history, whose search can last hours. Without a
    // library, the artists banned before stay so.
    if (libraries.length > 0) {
      await setUserBannedArtists(this.userId, readBannedArtists(libraries));
    }

    return true;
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
    let found: FoundListen[] = [];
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
    const kept = this.elements
      .slice(this.currentItem)
      .filter((content) => !isLeftOut(content));
    const leftOut = this.elements.length - this.currentItem - kept.length;
    if (leftOut > 0) {
      logger.info(`${leftOut} untitled or too short plays left out`);
    }
    await this.startLookups(countSearched(kept));
    for (let i = this.currentItem; i < this.elements.length; i += 1) {
      this.stopIfPaused();
      this.currentItem = i;
      const content = this.elements[i]!;
      if (isLeftOut(content)) {
        continue;
      }
      let item = getFromCache(
        this.userId.toString(),
        content.trackName,
        content.artistName,
      );
      if (!item) {
        item = await this.trySearching(content.artistName, content.trackName);
        await this.countLookups(1);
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
      // The minute of the account data is in UTC, which it does not say.
      found.push({
        track: item.track,
        playedAt: new Date(`${content.endTime}Z`),
      });
      if (found.length >= 20) {
        await this.storeFound(found);
        found = [];
      }
    }
    if (found.length > 0) {
      await this.storeFound(found);
      found = [];
    }
    // Once the titled plays are stored, for the local files to join the artists
    // and the albums they brought.
    await storeLocalPlays(
      this.user,
      getLocalPlays(this.elements, this.localFiles),
    );
    return true;
  };
}
