// The server gives the tracks, albums and artists that Spotify does not know an
// id of its own, after this prefix.
const LOCAL_ID_PREFIX = "local-";

// The server puts the local files it could not recognize under this id, as a
// track, an album and an artist: they have no page of their own.
const UNIDENTIFIED_LOCAL_ID = `${LOCAL_ID_PREFIX}unidentified`;

export const hasPage = ({ id }: { id: string }) => id !== UNIDENTIFIED_LOCAL_ID;

// The page of a song, an album or an artist, when it has one.
export const pageOf = (
  kind: "song" | "album" | "artist",
  item: { id: string },
) => (hasPage(item) ? `/${kind}/${item.id}` : undefined);

export const isLocal = ({ id }: { id: string }) =>
  id.startsWith(LOCAL_ID_PREFIX);
