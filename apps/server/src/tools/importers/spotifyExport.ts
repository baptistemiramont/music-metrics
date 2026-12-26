import { ImportLookups, WaitReason } from "@music-metrics/contract";
import { unlink } from "fs/promises";

import { z } from "zod";

import {
  setImporterStateCurrent,
  setImporterStateLookups,
  setImporterStateWait,
} from "../../database/queries/importer";
import { SpotifyTrack } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import {
  getTracksAlbumsArtists,
  storeTrackAlbumArtist,
} from "../../spotify/dbTools";
import { backgroundTurn } from "../apis/backgroundTurn";
import { SpotifyAPI } from "../apis/spotifyApi";
import { storeDetailsAtHand } from "../detailLookups";
import { logger } from "../logger";
import { retryPromise } from "../retry";
import { Listen, newImportMemory, storeListens } from "./listens";
import { ImportPausedError } from "./pause";
import { waitWhileHeldBack } from "./quota";
import { HistoryImporter, ImporterStateType } from "./types";

// What an import asks Spotify for
export type ImportClient = Pick<SpotifyAPI, "search" | "getArtist">;

// The listens of an export that names no version: their tracks are asked to
// Spotify, and their listens stored a batch at a time. Every request of an import waits
// its turn in the request budget, shared with the ISRC lookups.
export abstract class SpotifyExportImporter<
  T extends ImporterStateType,
  Item,
> implements HistoryImporter<T> {
  protected id = "";

  protected user: User;

  protected userId: string;

  protected elements: Item[] | null = null;

  // The index of the element read last.
  protected currentItem = 0;

  // The elements of the import read before these, those of another export.
  protected readBefore = 0;

  // Kept from one batch to the next, lost when the import resumes.
  private memory = newImportMemory();

  private spotifyApi: ImportClient;

  private fileSchema: z.ZodType<Item[]>;

  private pauseController = new AbortController();

  private lookups: ImportLookups = { done: 0, total: 0 };

  // Its client stops at its next request once the import is paused.
  constructor(
    user: User,
    fileSchema: z.ZodType<Item[]>,
    client?: ImportClient,
  ) {
    this.user = user;
    this.userId = user._id.toString();
    this.spotifyApi =
      client ??
      new SpotifyAPI(this.userId, backgroundTurn, this.pauseController.signal);
    this.fileSchema = fileSchema;
  }

  pause = () => this.pauseController.abort(new ImportPausedError());

  protected stopIfPaused = () => this.pauseController.signal.throwIfAborted();

  // Cut short by a pause, and kept on its state for the account to see the
  // import is not stuck.
  private waitOptions = {
    signal: this.pauseController.signal,
    onWaitChange: (until?: Date, reason?: WaitReason) =>
      setImporterStateWait(this.id, until, reason),
  };

  protected startLookups = (total: number) => {
    this.lookups = { done: 0, total };
    return setImporterStateLookups(this.id, this.lookups);
  };

  protected countLookups = (count: number) => {
    this.lookups.done += count;
    return setImporterStateLookups(this.id, this.lookups);
  };

  abstract run: (id: string) => Promise<boolean>;

  // Reads the elements out of the content of the files.
  protected abstract initWithFiles: (filePaths: string[]) => Promise<boolean>;

  // A request that keeps failing fails the import after 10 attempts in a
  // row, while a spent quota is waited for.
  protected askSpotify = <R>(request: (api: ImportClient) => Promise<R>) =>
    retryPromise(
      () => waitWhileHeldBack(() => request(this.spotifyApi), this.waitOptions),
      10,
      30,
      this.pauseController.signal,
    );

  // As soon as Spotify returns them: a listen then needs no more than the ids
  // of its version, which a stored version gives as well. Gives the primary
  // version each one counts under, its ISRC included.
  protected storeTracks = (spotifyTracks: SpotifyTrack[]) =>
    waitWhileHeldBack(async () => {
      await storeDetailsAtHand(spotifyTracks);
      const { tracks, albums, artists, primaryIdOf } =
        await getTracksAlbumsArtists(
          this.userId,
          spotifyTracks,
          this.spotifyApi,
        );
      await storeTrackAlbumArtist({ tracks, albums, artists });
      return primaryIdOf;
    }, this.waitOptions);

  // The import moves on once the batch is stored: stopped in between, it
  // stores the batch again, and its listens are then left out as duplicates.
  // An interrupted import resumes from the first element whose listens are not
  // stored yet, the one after the element read last.
  protected storeBatch = async (listens: Listen[]) => {
    await storeListens(this.userId, listens, this.memory);
    await setImporterStateCurrent(
      this.id,
      this.readBefore + this.currentItem + 1,
    );
  };

  protected initWithJSONContent = (content: unknown[]) => {
    const value = this.fileSchema.safeParse(content);
    if (value.success) {
      this.elements = value.data;
      return true;
    }
    logger.error(
      "If you submitted the right files and this error comes up, please open an issue with the following logs at https://github.com/Yooooomi/your_spotify",
      JSON.stringify(value.error.issues, null, " "),
    );
    return false;
  };

  init = async (
    existingState: { current: number } | null,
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

  cleanup = async (filePaths: string[]) => {
    await Promise.all(filePaths.map((f) => unlink(f)));
  };
}
