import { Track, TrackInfo, TrackInfoWithFullArtistAlbum } from "../types";
import { get } from "./http";

export const historyApi = {
  getTracks: (start: Date, end: Date, number: number, offset: number) =>
    get<TrackInfoWithFullArtistAlbum[]>("/spotify/gethistory", {
      number,
      offset,
      start,
      end,
    }),
  getLongestSessions: (start: Date, end: Date) =>
    get<
      {
        sessionLength: number;
        full_tracks: Record<string, Track>;
        distanceToLast: { distance: { subtract: number; info: TrackInfo }[] };
      }[]
    >("/spotify/top/sessions", { start, end }),
};
