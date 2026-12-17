// Built as a single module by the tests of the queries: the models they fill
// must be the ones the queries read, connected by the same mongoose.
export { connect, disconnect, Types } from "mongoose";
export {
  AlbumModel,
  ArtistModel,
  InfosModel,
  TrackModel,
  UserModel,
} from "../src/database/Models";
export {
  getArtistTimeline,
  getFirstAndLastListened,
  getTotalListeningOfArtist,
} from "../src/database/queries/artist";
export {
  CollaborativeMode,
  getCollaborativeBestAlbums,
  getCollaborativeBestArtists,
  getCollaborativeBestSongs,
} from "../src/database/queries/collaborative";
export {
  getBest,
  getMostListenedArtist,
  getMostListenedSongs,
  getRankOf,
  ItemType,
} from "../src/database/queries/stats";
export { storeListens } from "../src/tools/importers/listens";
