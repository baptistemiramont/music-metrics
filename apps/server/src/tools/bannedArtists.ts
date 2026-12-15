import { z } from "zod";

// The library of the account data, where Spotify lists the artists the user
// told it not to play.
export const libraryFileSchema = z.object({
  bannedArtists: z.array(z.object({ uri: z.string() })),
});

export type LibraryFile = z.infer<typeof libraryFileSchema>;

const ARTIST_URI = /^spotify:artist:(\w+)$/;

// The ids of the artists banned, each once: the files of a single import
// ban together, and an artist stored twice would be tagged no differently.
export function readBannedArtists(libraryFiles: LibraryFile[]): string[] {
  const ids = libraryFiles.flatMap(({ bannedArtists }) =>
    bannedArtists.flatMap(({ uri }) => ARTIST_URI.exec(uri)?.[1] ?? []),
  );
  return [...new Set(ids)];
}
