import type { SpotifyImage } from "./items.ts";

export interface Playlist {
  id: string;
  name: string;
  images: SpotifyImage[] | null;
}
