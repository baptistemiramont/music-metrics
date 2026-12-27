// Built as a single module by the tests of the queries: the models they fill
// must be the ones the queries read, connected by the same mongoose, and the
// cache an importer reads the one the tests fill.
export { CollaborativeMode } from "@music-metrics/contract";
export { connect, disconnect, Types } from "mongoose";
export { app } from "../src/app";
export {
  AlbumModel,
  ArtistModel,
  GlobalPreferencesModel,
  InfosModel,
  SpokenPlayModel,
  SpokenTitleModel,
  TrackModel,
  UserModel,
} from "../src/database/Models";
export {
  getAlbumListens,
  getAlbumSongs,
  getAlbumTimeline,
} from "../src/database/queries/album";
export {
  getArtistListens,
  getArtistTimeline,
  getFirstAndLastListened,
  getArtistAlbums,
  getArtistSongs,
  getTotalListeningOfArtist,
} from "../src/database/queries/artist";
export {
  getCollaborativeBestAlbums,
  getCollaborativeBestArtists,
  getCollaborativeBestSongs,
} from "../src/database/queries/collaborative";
export {
  getExploration,
  getLastingDiscoveries,
  getLateDiscoveries,
  getNewArtists,
  getNewSongs,
  getReleases,
  getReturns,
} from "../src/database/queries/discoveries";
export {
  getCurrentStreak,
  getDeepDives,
  getHookedSongs,
  getHooksOfPeriod,
  getListeningDays,
  getPartOfDay,
  getPartsOfDay,
  getTypicalWeek,
  getVariety,
} from "../src/database/queries/habits";
export {
  createImporterState,
  getImporterState,
  getUserImporterState,
} from "../src/database/queries/importer";
export {
  createPrivateData,
  getPrivateData,
} from "../src/database/queries/privateData";
export {
  correctListen,
  creditListensOf,
  removeListens,
} from "../src/database/queries/listens";
export { generateRecap, getRecap } from "../src/database/queries/recap";
export { findSearchHits } from "../src/database/queries/searchHits";
export { ItemType } from "../src/database/queries/itemType";
export {
  albumDateRatio,
  differentArtistsPer,
  getDayRepartition,
  getMostListenedArtist,
  getMostListenedSongs,
  getSongsPer,
  getTimePer,
} from "../src/database/queries/overTime";
export { getBest, getRankOf } from "../src/database/queries/tops";
export {
  getAlwaysThere,
  getEras,
  getFastestArtists,
  getForgottenFavorites,
  getHooksPerYear,
} from "../src/database/queries/journey";
export {
  getArtistShares,
  getGenres,
  getReleaseYearList,
  getReleaseYearsPer,
} from "../src/database/queries/taste";
export {
  getSpokenPlays,
  getSpokenSummary,
  getSpokenTitles,
} from "../src/database/queries/spoken";
export { getOnThisDay } from "../src/database/queries/onThisDay";
export {
  getListenedAlbumsOfTrack,
  getSongListens,
  getSongTimeline,
  getTrackRecentHistory,
} from "../src/database/queries/track";
export { getSongs } from "../src/database/queries/user";
export {
  getBudgetUsage,
  recordSpotifyRequest,
} from "../src/database/queries/spotifyRequests";
export { up as removeLeftImportFiles } from "../src/migrations/1797543837263-remove_left_import_files";
export { up as forgetListensListedInAccounts } from "../src/migrations/1797614983893-forget_listens_listed_in_accounts";
export { up as markListensOfBlacklistedArtists } from "../src/migrations/1797614983894-mark_listens_of_blacklisted_artists";
export {
  getTracksAlbumsArtists,
  storeIterationOfLoop,
} from "../src/spotify/dbTools";
export { clearCache } from "../src/tools/importers/cache";
export { FullPrivacyImporter } from "../src/tools/importers/full_privacy";
export { PrivacyImporter } from "../src/tools/importers/privacy";
export { SpotifyAPI } from "../src/tools/apis/spotifyApi";
export { BudgetUsedUpError } from "../src/tools/apis/backgroundTurn";
export {
  HttpError,
  QuotaExceededError,
} from "../src/tools/apis/queueHttpClient";
export {
  canUserImport,
  cleanupImport,
  removeUnclaimedImportFiles,
  resumeImportsAtStart,
  runImporter,
  startImporter,
} from "../src/tools/importers/importer";
export {
  createDetailLookups,
  storeDetailsAtHand,
} from "../src/tools/detailLookups";
export {
  countAwaited,
  countCompletedListens,
  getReachedAt,
} from "../src/database/queries/awaitedDetails";
export { lookUpGenres } from "../src/tools/genreLookups";
export { keepTracklist } from "../src/tools/tracklist";
export { newImportMemory, storeListens } from "../src/tools/importers/listens";
export { Database } from "../src/tools/database";
export { longWriteDbLock } from "../src/tools/lock";
export { notAlreadyImporting } from "../src/tools/middleware";
export {
  notifyAccessRefused,
  notifyImportEnded,
  rearmAccessRefused,
  sendDueNotifications,
} from "../src/tools/notifications/notify";
export { deleteUser } from "../src/tools/user";
