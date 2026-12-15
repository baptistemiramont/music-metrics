// The server gives the tracks, albums and artists that Spotify does not know an
// id of its own, after this prefix.
const LOCAL_ID_PREFIX = "local-";

// The server puts the local files it could not recognize under this id, as a
// track, an album and an artist: they have no page of their own.
const UNIDENTIFIED_LOCAL_ID = `${LOCAL_ID_PREFIX}unidentified`;

export const hasPage = ({ id }: { id: string }) => id !== UNIDENTIFIED_LOCAL_ID;

export const isLocal = ({ id }: { id: string }) =>
  id.startsWith(LOCAL_ID_PREFIX);
