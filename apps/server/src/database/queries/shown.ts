import { AlbumModel, ArtistModel, TrackModel } from "../Models";
import {
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
} from "./statsTools";

// A song as the lists show it: its version, its album and its main artist
export async function songsShown(ids: string[]) {
  const songs = await TrackModel.aggregate<{
    id: string;
    track: unknown;
    album: unknown;
    artist: unknown;
  }>([
    { $match: { id: { $in: ids } } },
    { $project: { _id: 0, id: 1 } },
    { $lookup: lightTrackLookupPipeline() },
    { $unwind: "$track" },
    { $lookup: lightAlbumLookupPipeline() },
    { $unwind: "$album" },
    { $lookup: lightArtistLookupPipeline() },
    { $unwind: "$artist" },
  ]);
  return new Map(songs.map(({ id, ...song }) => [id, song]));
}

// An artist as the lists show them
export async function artistsShown(ids: string[]) {
  const artists = await ArtistModel.find(
    { id: { $in: ids } },
    { _id: 1, id: 1, name: 1, images: 1, genres: 1 },
  ).lean();
  return new Map(artists.map((artist) => [artist.id, artist]));
}

// An album as the lists show it, with its main artist
export async function albumsShown(ids: string[]) {
  const albums = await AlbumModel.find(
    { id: { $in: ids } },
    { _id: 1, id: 1, name: 1, artists: 1, images: 1 },
  ).lean();
  const mainArtists = await artistsShown(
    albums.flatMap(({ artists }) => artists.slice(0, 1)),
  );
  return new Map(
    albums.flatMap((album) => {
      const artist = mainArtists.get(album.artists[0] ?? "");
      return artist ? [[album.id, { album, artist }] as const] : [];
    }),
  );
}
