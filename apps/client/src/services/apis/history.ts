import { Track, TrackInfo, TrackInfoWithFullArtistAlbum } from "../types";
import { ListOrder } from "../listOrder";
import { get } from "./http";

export const historyApi = {
  getTracks: (
    start: Date,
    end: Date,
    number: number,
    offset: number,
    order?: Partial<ListOrder>,
  ) =>
    get<TrackInfoWithFullArtistAlbum[]>("/spotify/gethistory", {
      number,
      offset,
      start,
      end,
      ...order,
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
