// Built as a single module by musicBrainz.test.mjs: the error it checks must
// be the class the requests throw, not a copy from another build.
export {
  genresOnMusicBrainz,
  MusicBrainzUnavailableError,
} from "../src/tools/musicBrainz";
