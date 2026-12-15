// The server puts the local files it could not recognize under this id, as a
// track, an album and an artist: they have no page of their own.
const UNIDENTIFIED_LOCAL_ID = "local-unidentified";

export const hasPage = ({ id }: { id: string }) => id !== UNIDENTIFIED_LOCAL_ID;
