import { readFile, unlink } from "fs/promises";

import { z } from "zod";

import { setImporterStateCurrent } from "../../database/queries/importer";
import { User } from "../../database/schemas/user";
import {
  ExtendedHistoryLine,
  getLocalPlaysOfExtendedHistory,
  isLocalUri,
  MIN_PLAYED_MS,
} from "../localFiles";
import { longWriteDbLock } from "../lock";
import { logger } from "../logger";
import { Unpack } from "../types";
import { ArtistIds, ExtendedPlay, storeExtendedPlays } from "./extendedPlays";
import { storeLocalPlays } from "./localPlays";
import { ImportPausedError } from "./pause";
import { PrivacyImporter } from "./privacy";
import {
  ImportedSpokenPlay,
  spokenLineSchema,
  spokenPlayOf,
  storeSpokenPlays,
} from "./spokenPlays";
import { ImportClient } from "./spotifyExport";
import { FullPrivacyImporterState, HistoryImporter } from "./types";

const fullPrivacyFileSchema = z.array(
  spokenLineSchema.extend({
    ts: z.string(),
    ms_played: z.number(),
    spotify_track_uri: z.string().nullable(),
    master_metadata_track_name: z.string().nullable(),
    master_metadata_album_artist_name: z.string().nullable(),
    master_metadata_album_album_name: z.string().nullish(),
  }),
);

export type FullPrivacyItem = Unpack<z.infer<typeof fullPrivacyFileSchema>>;

const readJson = async (path: string): Promise<unknown> =>
  JSON.parse((await readFile(path)).toString());

const isExtendedHistory = (content: unknown) =>
  Array.isArray(content) &&
  (content.length === 0 || content[0]?.ms_played !== undefined);

// The play a line of the history counts for, none for one the import leaves
// out: a short one, one Spotify lost the title of, one of a local file, which
// its URI names instead of an id, or one of a podcast or an audiobook.
const playOf = (line: FullPrivacyItem): ExtendedPlay | undefined => {
  const uri = line.spotify_track_uri;
  const title = line.master_metadata_track_name;
  const artist = line.master_metadata_album_artist_name;
  if (
    !uri ||
    isLocalUri(uri) ||
    !title ||
    !artist ||
    line.ms_played < MIN_PLAYED_MS
  ) {
    return undefined;
  }
  const versionId = uri.split(":")[2];
  if (!versionId) {
    logger.warn(`Could not get spotify id from uri: ${uri}`);
    return undefined;
  }
  return {
    versionId,
    title,
    artist,
    album: line.master_metadata_album_album_name ?? "",
    playedAt: new Date(line.ts),
    playedMs: line.ms_played,
  };
};

interface HistoryFile {
  path: string;
  lines: number;
  // The time of its first line, in the format of the export, which sorts
  since: string;
}

// The extended streaming history, whose listens are stored at once with what
// it tells: the details of their versions are asked to Spotify later, by the
// detail lookups. Its files are read one at a time, the latest first, as years
// of history do not fit in memory. The account data given along comes after,
// for what the extended history does not hold.
export class FullPrivacyImporter implements HistoryImporter<"full-privacy"> {
  private user: User;

  private userId: string;

  private files: HistoryFile[] = [];

  private historyLines = 0;

  private accountData: PrivacyImporter;

  private hasAccountData = false;

  private resumeFrom = 0;

  private pauseController = new AbortController();

  constructor(user: User, client?: ImportClient) {
    this.user = user;
    this.userId = user._id.toString();
    this.accountData = new PrivacyImporter(user, client);
  }

  pause = () => {
    this.pauseController.abort(new ImportPausedError());
    this.accountData.pause();
  };

  init = async (
    existingState: Pick<FullPrivacyImporterState, "current"> | null,
    filePaths: string[],
  ) => {
    const accountDataPaths: string[] = [];
    try {
      for (const path of filePaths) {
        const content = await readJson(path);
        if (!isExtendedHistory(content)) {
          accountDataPaths.push(path);
          continue;
        }
        const history = fullPrivacyFileSchema.safeParse(content);
        if (!history.success) {
          logger.error(
            "A file of the extended streaming history could not be read",
            JSON.stringify(history.error.issues.slice(0, 5), null, " "),
          );
          return null;
        }
        const [first] = history.data;
        if (first) {
          const { length: lines } = history.data;
          this.files.push({ path, lines, since: first.ts });
        }
      }
    } catch (error) {
      logger.error(error);
      return null;
    }
    this.files.sort((a, b) => (a.since < b.since ? 1 : -1));
    this.historyLines = this.files.reduce((sum, { lines }) => sum + lines, 0);
    this.resumeFrom = existingState?.current ?? 0;
    if (accountDataPaths.length === 0) {
      return { total: this.historyLines };
    }
    this.hasAccountData = true;
    const inited = await this.accountData.init(
      { current: Math.max(0, this.resumeFrom - this.historyLines) },
      accountDataPaths,
    );
    return inited && { total: this.historyLines + inited.total };
  };

  // Read again from its start when it was interrupted: its listens stored
  // before are known, and not stored twice.
  private storeHistory = async (id: string) => {
    const artistIds: ArtistIds = new Map();
    const localLines: ExtendedHistoryLine[] = [];
    const spokenPlays: ImportedSpokenPlay[] = [];
    let read = 0;
    for (const { path, lines } of this.files) {
      this.pauseController.signal.throwIfAborted();
      const history = fullPrivacyFileSchema.parse(await readJson(path));
      // The detail lookups replace the artists it names: never meanwhile
      await longWriteDbLock.lock();
      try {
        await storeExtendedPlays(
          this.userId,
          history.flatMap((line) => playOf(line) ?? []),
          artistIds,
        );
      } finally {
        longWriteDbLock.unlock();
      }
      // Those kept may have been replaced once the lock is released
      artistIds.clear();
      localLines.push(
        ...history.filter((line) => isLocalUri(line.spotify_track_uri)),
      );
      spokenPlays.push(...history.flatMap((line) => spokenPlayOf(line) ?? []));
      read += lines;
      await setImporterStateCurrent(id, read);
    }
    // Once the tracks are stored, for the local files to join the artists and
    // the albums they brought.
    await storeLocalPlays(
      this.user,
      getLocalPlaysOfExtendedHistory(localLines),
    );
    await storeSpokenPlays(this.userId, spokenPlays);
  };

  run = async (id: string) => {
    if (this.resumeFrom <= this.historyLines) {
      await this.storeHistory(id);
    }
    this.pauseController.signal.throwIfAborted();
    return this.hasAccountData
      ? this.accountData.run(id, this.historyLines)
      : true;
  };

  cleanup = async (filePaths: string[]) => {
    await Promise.all(filePaths.map((path) => unlink(path)));
  };
}
