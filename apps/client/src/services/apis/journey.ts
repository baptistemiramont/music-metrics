import {
  AlwaysThere,
  CountedList,
  Eras,
  FastArtist,
  ForgottenFavorite,
  QuietFor,
  YearHooks,
} from "@music-metrics/contract";
import { get } from "./http";

export const journeyApi = {
  getEras: () => get<Eras>("/spotify/journey/eras"),
  getForgottenSongs: (since: QuietFor, limit?: number) =>
    get<CountedList<ForgottenFavorite<"songs">>>(
      "/spotify/journey/forgotten/songs",
      { since, limit },
    ),
  getForgottenArtists: (since: QuietFor, limit?: number) =>
    get<CountedList<ForgottenFavorite<"artists">>>(
      "/spotify/journey/forgotten/artists",
      { since, limit },
    ),
  getSongsAlwaysThere: (limit?: number) =>
    get<CountedList<AlwaysThere<"songs">>>(
      "/spotify/journey/always-there/songs",
      { limit },
    ),
  getArtistsAlwaysThere: (limit?: number) =>
    get<CountedList<AlwaysThere<"artists">>>(
      "/spotify/journey/always-there/artists",
      { limit },
    ),
  getFastestArtists: (limit?: number) =>
    get<CountedList<FastArtist>>("/spotify/journey/fastest", { limit }),
  getHooksPerYear: () => get<YearHooks[]>("/spotify/journey/hooks"),
};
