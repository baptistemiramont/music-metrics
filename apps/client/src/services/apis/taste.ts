import {
  ArtistShares,
  CountedList,
  Genres,
  ReleaseYearList,
  ReleaseYears,
  Timesplit,
  YearAlbum,
  YearSong,
} from "@music-metrics/contract";
import { get } from "./http";

export const tasteApi = {
  getGenres: (start: Date, end: Date, limit?: number) =>
    get<Genres>("/spotify/taste/genres", { start, end, limit }),
  getArtistShares: (start: Date, end: Date) =>
    get<ArtistShares>("/spotify/taste/artist_shares", { start, end }),
  getReleaseYearList: (
    start: Date,
    end: Date,
    year: string,
    type: ReleaseYearList,
    limit?: number,
  ) =>
    get<CountedList<YearSong | YearAlbum>>(
      `/spotify/taste/release_years/${year}/${type}`,
      { start, end, limit },
    ),
  getReleaseYearsPer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<ReleaseYears[]>("/spotify/taste/release_years_per", {
      start,
      end,
      timeSplit,
    }),
};
