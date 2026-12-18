import { readFile } from "fs/promises";

import { z } from "zod";

import { getTracks as getStoredTracks } from "../../database";
import { getAccountDataPeriods } from "../../database/queries/importer";
import { getStoredIds } from "../../database/queries/track";
import { Track } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import { SEVERAL_TRACKS_MAX } from "../apis/spotifyApi";
import { getLocalPlaysOfExtendedHistory, isLocalUri } from "../localFiles";
import { logger } from "../logger";
import { Unpack } from "../types";
import { compact } from "../arrays";
import { getFromCacheString, setToCacheString } from "./cache";
import { fromSpotify, Listen, ListenedVersion } from "./listens";
import { storeLocalPlays } from "./localPlays";
import { isWithinPeriods } from "./period";
import { ImportClient, SpotifyExportImporter } from "./spotifyExport";
import { ImportPeriod } from "./types";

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

const addListens = (
  listens: Listen[],
  track: ListenedVersion,
  playedAts: string[],
) => {
  for (const playedAt of playedAts) {
    listens.push({ track, playedAt: new Date(playedAt) });
  }
};

// The version a play of the history counts for, none for a play the import
// leaves out.
const versionIdOf = (content: FullPrivacyItem, periods: ImportPeriod[]) => {
  const uri = content.spotify_track_uri;
  if (isLocalUri(uri)) {
    // Spotify does not know a local file: its URI names it instead of an id,
    // and its plays are stored once the versions are.
    return undefined;
  }
  if (
    !uri ||
    !content.master_metadata_track_name ||
    !content.master_metadata_album_artist_name
  ) {
    return undefined;
  }
  if (content.ms_played < 30 * 1000) {
    return undefined;
  }
  if (isWithinPeriods(periods, new Date(content.ts))) {
    // Already imported from the account data (see PrivacyImporterState).
    return undefined;
  }
  const id = FullPrivacyImporter.idFromSpotifyURI(uri);
  if (!id) {
    logger.warn(`Could not get spotify id from uri: ${uri}`);
  }
  return id || undefined;
};

// The versions to ask Spotify for, those not stored yet, once each.
const countUnknown = async (ids: (string | undefined)[]) => {
  const distinct = [...new Set(compact(ids))];
  const stored = await getStoredIds(distinct);
  return distinct.filter((id) => !stored.has(id)).length;
};

const fromStored = (track: Track): ListenedVersion => ({
  id: track.id,
  name: track.name,
  albumId: track.album,
  artistIds: Array.from(track.artists),
  durationMs: track.duration_ms,
});

export class FullPrivacyImporter extends SpotifyExportImporter<
  "full-privacy",
  FullPrivacyItem
> {
  constructor(user: User, client?: ImportClient) {
    super(user, fullPrivacyFileSchema, client);
  }

  static idFromSpotifyURI = (uri: string) => uri.split(":")[2];

  search = async (spotifyIds: string[]) => {
    if (spotifyIds.length === 0) {
      return [];
    }
    return this.askSpotify((api) => api.getSeveralTracks(spotifyIds));
  };

  protected initWithFiles = async (filePaths: string[]) => {
    const files = await Promise.all(filePaths.map((f) => readFile(f)));
    const filesContent = files.map((f) => JSON.parse(f.toString()));

    const totalContent = filesContent.reduce<FullPrivacyItem[]>((acc, curr) => {
      acc.push(...curr);
      return acc;
    }, []);

    return this.initWithJSONContent(totalContent);
  };

  resolvePendingListens = async (
    idsToSearch: Record<string, string[]>,
    items: Listen[],
    force = false,
  ) => {
    const ids = Object.keys(idsToSearch);
    // Waits for enough versions to fill a request to Spotify.
    if (ids.length < SEVERAL_TRACKS_MAX && !force) {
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
    if (missingIds.length > 0) {
      await this.countLookups(missingIds.length);
    }
    await this.storeTracks(compact(searchedItems));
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
    // The first element whose listens wait in idsToSearch for their version,
    // from which an interrupted import resumes, or they would never be stored.
    // Their versions are found all at once, when idsToSearch is emptied.
    let firstPending: number | undefined;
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
    const versionIds = this.elements.map((content) =>
      versionIdOf(content, accountData.periods),
    );
    const leftOut = versionIds.filter((versionId) => !versionId).length;
    if (leftOut > 0) {
      logger.info(
        `${leftOut} plays left out: local files, plays shorter than 30 seconds or imported from the account data`,
      );
    }
    await this.startLookups(
      await countUnknown(versionIds.slice(this.currentItem)),
    );
    for (let i = this.currentItem; i < this.elements.length; i += 1) {
      this.stopIfPaused();
      this.currentItem = i;
      logger.info(`Importing... (${i}/${this.elements.length})`);
      const content = this.elements[i]!;
      const spotifyId = versionIds[i];
      if (!spotifyId) {
        continue;
      }
      const item = getFromCacheString(this.userId.toString(), spotifyId);
      if (!item) {
        const arrayOfPlayedAt = idsToSearch[spotifyId] ?? [];
        arrayOfPlayedAt.push(content.ts);
        idsToSearch[spotifyId] = arrayOfPlayedAt;
        firstPending ??= i;
        idsToSearch = await this.resolvePendingListens(idsToSearch, items);
        if (Object.keys(idsToSearch).length === 0) {
          firstPending = undefined;
        }
      } else if (item.exists) {
        items.push({
          track: fromSpotify(item.track),
          playedAt: new Date(content.ts),
        });
      }
      if (items.length >= 20) {
        await this.storeBatch(items, firstPending);
        items = [];
      }
    }
    await this.resolvePendingListens(idsToSearch, items, true);
    if (items.length > 0) {
      await this.storeBatch(items);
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
}
