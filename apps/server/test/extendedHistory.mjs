// The plays of the extended streaming history of these versions, by their
// Spotify ids, one a day from the first of March.
export const playsOf = (ids) =>
  ids.map((id, day) => ({
    ts: new Date(Date.UTC(2026, 2, 1 + day, 12)).toISOString(),
    ms_played: 180_000,
    spotify_track_uri: `spotify:track:${id}`,
    master_metadata_track_name: id,
    master_metadata_album_artist_name: "singer",
  }));

// A version as Spotify returns it, sung by "singer" on the album "album".
export const spotifyVersionOf = (id) => ({
  id,
  name: id,
  duration_ms: 180_000,
  album: { id: "album", name: "album", artists: [], images: [] },
  artists: [{ id: "singer", name: "singer" }],
});
