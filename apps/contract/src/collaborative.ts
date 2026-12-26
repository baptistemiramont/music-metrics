import type { ShownAlbum, ShownArtist, ShownSong } from "./items.ts";

// How the items accounts share are ranked: by the average of the shares each
// gives them, or by the smallest one
export const CollaborativeMode = {
  AVERAGE: "average",
  MINIMA: "minima",
} as const;
export type CollaborativeMode =
  (typeof CollaborativeMode)[keyof typeof CollaborativeMode];

// The shares of an item. For each account by its id, its listens, all those of
// the period and the share are numbers: <id>, total_<id>, percent_<id>.
export type AffinityShares = {
  _id: string;
  average_percents: number;
  minima: number;
  [ofAccount: string]: unknown;
};

export type AffinitySong = AffinityShares & ShownSong;
export type AffinityAlbum = AffinityShares & {
  album: ShownAlbum;
  artist: ShownArtist;
};
export type AffinityArtist = AffinityShares & { artist: ShownArtist };
