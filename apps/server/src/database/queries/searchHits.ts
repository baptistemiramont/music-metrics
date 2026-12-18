import { nameHolding } from "../../tools/text";
import { AlbumModel, ArtistModel, TrackModel } from "../Models";

// What a search finds, by the ids of the songs, albums and artists its text
// is found in, whatever its case and accents. Each list matches its rows by
// what they show: a top of songs by the listened album of a song, a history
// by the album of its primary version.
export interface SearchHits {
  // The songs it is found in the title or a credited artist of.
  songs: string[];
  // The songs it is found in the album of.
  songsOfAlbums: string[];
  // The albums it is found in the name of.
  albums: string[];
  // The albums it is found in an artist of.
  albumsOfArtists: string[];
  // The artists it is found in the name of.
  artists: string[];
  // The artists it is found in a genre of.
  artistsOfGenres: string[];
}

const ids = async (found: Promise<{ id: string }[]>) =>
  (await found).map(({ id }) => id);

// A merged version has no listens of its own: its song is found under the
// primary version.
const primary = { mergedInto: { $exists: false } };

// Read in the songs, albums and artists themselves: a list then keeps the
// items found, without reading the names of all of its items.
export async function findSearchHits(search: string): Promise<SearchHits> {
  const name = nameHolding(search);
  const [titled, albums, artists, artistsOfGenres] = await Promise.all([
    ids(TrackModel.find({ name, ...primary }, { id: 1 }).lean()),
    ids(AlbumModel.find({ name }, { id: 1 }).lean()),
    ids(ArtistModel.find({ name }, { id: 1 }).lean()),
    ids(ArtistModel.find({ genres: name }, { id: 1 }).lean()),
  ]);
  const [songsOfArtists, songsOfAlbums, albumsOfArtists] = await Promise.all([
    ids(
      TrackModel.find(
        { artists: { $in: artists }, ...primary },
        { id: 1 },
      ).lean(),
    ),
    ids(
      TrackModel.find({ album: { $in: albums }, ...primary }, { id: 1 }).lean(),
    ),
    ids(AlbumModel.find({ artists: { $in: artists } }, { id: 1 }).lean()),
  ]);
  return {
    songs: [...titled, ...songsOfArtists],
    songsOfAlbums,
    albums,
    albumsOfArtists,
    artists,
    artistsOfGenres,
  };
}
