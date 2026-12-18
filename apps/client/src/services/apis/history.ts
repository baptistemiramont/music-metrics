import { Track, TrackInfo, TrackInfoWithFullArtistAlbum } from "../types";
import { ListOrder } from "../listOrder";
import { get, post } from "./http";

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
  // The listens the account removed from its statistics, the latest first.
  getRemovedListens: (number: number, offset: number) =>
    get<TrackInfoWithFullArtistAlbum[]>("/spotify/removed-listens", {
      number,
      offset,
    }),
  getRemovedListensCount: () =>
    get<{ count: number }>("/spotify/removed-listens/count"),
  removeListens: (ids: string[]) => post("/spotify/listens/remove", { ids }),
  restoreListens: (ids: string[]) => post("/spotify/listens/restore", { ids }),
  restoreAllListens: () => post("/spotify/listens/restore-all"),
};
