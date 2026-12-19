import { RankResponse } from "../rank";
import { Album, Artist, TrackInfo, TrackWithAlbum } from "../types";
import { get, post } from "./http";

export type ArtistStatsResponse = {
  artist: Artist;
  firstLast: {
    first: TrackInfo & { track: TrackWithAlbum };
    last: TrackInfo & { track: TrackWithAlbum };
  };
  mostListened: { _id: string; count: number; track: TrackWithAlbum }[];
  albumMostListened: { _id: string; count: number; album: Album }[];
  /** Every listen the artist is credited on, of which the featured ones */
  total: { count: number; featured: number; differents: number };
};

// The plays and the time listened of a month, an ISO weekday (1 is Monday) or
// an hour, in the stats timezone
export type TimelineCount<Id> = { _id: Id; plays: number; durationMs: number };
export type TimelineCounts = {
  months: TimelineCount<{ year: number; month: number }>[];
  weekdays: TimelineCount<number>[];
  hours: TimelineCount<number>[];
};
// From and to: "YYYY-MM", both included. plays: the artist's during the era,
// total: all plays.
export type Era = { from: string; to: string; plays: number; total: number };
// The deep dive of an artist or the hook of a song. start: "YYYY-MM-DD", its
// first day with plays.
export type Stretch = {
  kind: "first" | "comeback" | "again";
  start: string;
  weeks: number;
  plays: number;
  ongoing: boolean;
};
export type DeepDive = Stretch;
// Weeks start on Sunday. firstWeek: "YYYY-MM-DD", the first day of the week
// of the first play. weeks: the plays of each week from it to this one.
export type Weeks = { firstWeek: string; weeks: number[] };
export type ArtistWeeks = Weeks & { dives: DeepDive[] };
// How an artist, a song or an album was listened to over its whole history
export type Timeline = TimelineCounts & {
  // All the listening between the first and the last listen of the item
  overall: TimelineCounts;
  // "YYYY-MM-DD" in the stats timezone, the day the months and weeks run to
  today: string;
  weeks: Weeks | null;
};
export type ArtistTimelineResponse = Timeline & {
  eras: Era[];
  weeks: ArtistWeeks | null;
};

export const artistsApi = {
  getArtists: (ids: string[]) => get<Artist[]>(`/artist/${ids.join(",")}`),
  getArtistStats: (id: string) =>
    get<ArtistStatsResponse | { code: "NEVER_LISTENED" }>(
      `/artist/${id}/stats`,
    ),
  getArtistTimeline: (id: string) =>
    get<ArtistTimelineResponse | { code: "NEVER_LISTENED" }>(
      `/artist/${id}/timeline`,
    ),
  getArtistRank: (id: string) => get<RankResponse>(`/artist/${id}/rank`),
  blacklistArtist: (artistId: string) => post(`/artist/blacklist/${artistId}`),
  unblacklistArtist: (artistId: string) =>
    post(`/artist/unblacklist/${artistId}`),
  linkLocalArtist: (artistId: string, toArtistId: string) =>
    post(`/artist/link/${artistId}/${toArtistId}`),
  unlinkLocalArtist: (artistId: string) => post(`/artist/unlink/${artistId}`),
  getLinkedLocalArtists: (artistId: string) =>
    get<Artist[]>(`/artist/${artistId}/linked`),
};
