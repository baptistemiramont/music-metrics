import { Track, TrackInfo, TrackInfoWithFullArtistAlbum } from "../types";
import { HistoryItem } from "../itemHistory";
import { ListOrder, Sorting } from "../listOrder";
import { get, post } from "./http";

// The path of an item on the server, where a song is a track
const serverPath: Record<HistoryItem, string> = {
  artist: "artist",
  album: "album",
  song: "track",
};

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
  // The listens of an artist, an album or a song as its page counts them, of
  // one month "YYYY-MM" when one is given
  getItemListens: (
    item: HistoryItem,
    id: string,
    number: number,
    offset: number,
    order: Sorting & { month?: string },
  ) =>
    get<TrackInfoWithFullArtistAlbum[]>(`/${serverPath[item]}/${id}/listens`, {
      number,
      offset,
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
