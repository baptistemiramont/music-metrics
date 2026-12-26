import {
  Album,
  AlbumDateRatio,
  Artist,
  BestOfHour,
  DifferentArtistsPer,
  FeatRatio,
  MostListenedArtists,
  MostListenedSongs,
  SongsPer,
  TimeOfHour,
  TimePer,
  Timesplit,
  TopItem,
  Track,
} from "@music-metrics/contract";
import { ListOrder } from "../listOrder";
import { get } from "./http";

export const statsApi = {
  mostListened: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<MostListenedSongs[]>("/spotify/most_listened", {
      start,
      end,
      timeSplit,
    }),
  mostListenedArtist: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<MostListenedArtists[]>("/spotify/most_listened_artist", {
      start,
      end,
      timeSplit,
    }),
  songsPer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<SongsPer[]>("/spotify/songs_per", { start, end, timeSplit }),
  timePer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<TimePer[]>("/spotify/time_per", { start, end, timeSplit }),
  featRatio: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<FeatRatio[]>("/spotify/feat_ratio", { start, end, timeSplit }),
  albumDateRatio: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<AlbumDateRatio[]>("/spotify/album_date_ratio", {
      start,
      end,
      timeSplit,
    }),
  differentArtistsPer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<DifferentArtistsPer[]>("/spotify/different_artists_per", {
      start,
      end,
      timeSplit,
    }),
  timePerHourOfDay: (start: Date, end: Date) =>
    get<TimeOfHour[]>("/spotify/time_per_hour_of_day", { start, end }),
  getBestSongs: (
    start: Date,
    end: Date,
    nb: number,
    offset: number,
    order?: Partial<ListOrder>,
  ) =>
    get<TopItem[]>("/spotify/top/songs", { start, end, nb, offset, ...order }),
  getBestArtists: (
    start: Date,
    end: Date,
    nb: number,
    offset: number,
    order?: Partial<ListOrder>,
  ) =>
    get<TopItem[]>("/spotify/top/artists", {
      start,
      end,
      nb,
      offset,
      ...order,
    }),
  getBestAlbums: (
    start: Date,
    end: Date,
    nb: number,
    offset: number,
    order?: Partial<ListOrder>,
  ) =>
    get<TopItem[]>("/spotify/top/albums", { start, end, nb, offset, ...order }),
  // The genres the lists of the period are narrowed to, the best first.
  getTopGenres: (start: Date, end: Date) =>
    get<string[]>("/spotify/top/genres", { start, end }),
  getBestSongsOfHour: (start: Date, end: Date) =>
    get<BestOfHour<Track>[]>("/spotify/top/hour-repartition/songs", {
      start,
      end,
    }),
  getBestAlbumsOfHour: (start: Date, end: Date) =>
    get<BestOfHour<Album>[]>("/spotify/top/hour-repartition/albums", {
      start,
      end,
    }),
  getBestArtistsOfHour: (start: Date, end: Date) =>
    get<BestOfHour<Artist>[]>("/spotify/top/hour-repartition/artists", {
      start,
      end,
    }),
};
