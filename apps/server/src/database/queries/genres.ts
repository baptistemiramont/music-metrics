import { LOCAL_ID } from "../../tools/localFiles";
import { ArtistModel } from "../Models";

// MusicBrainz may have votes for an artist it had none for a while ago
const ASK_AGAIN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

// The genres of an artist, as an update computes them from the ones stored:
// MusicBrainz's, or Spotify's when it has none. Read when written, it cannot
// undo genres that MusicBrainz gave meanwhile.
export const shownGenres = {
  $cond: [
    { $gt: [{ $size: { $ifNull: ["$musicBrainzGenres", []] } }, 0] },
    "$musicBrainzGenres",
    { $ifNull: ["$spotifyGenres", "$genres"] },
  ],
};

// The Spotify artists MusicBrainz was never asked about, or had no genre for
// 30 days ago, the first stored first.
export const getArtistIdsToLookUp = async (max: number, now: Date) =>
  (
    await ArtistModel.find(
      {
        id: { $not: LOCAL_ID },
        $or: [
          { genresLookedUpAt: { $exists: false } },
          {
            musicBrainzGenres: { $size: 0 },
            genresLookedUpAt: {
              $lt: new Date(now.getTime() - ASK_AGAIN_AFTER_MS),
            },
          },
        ],
      },
      { id: 1 },
    )
      .sort({ _id: 1 })
      .limit(max)
      .lean()
  ).map(({ id }) => id);

// The genres MusicBrainz gave take the place of Spotify's, which are kept
// aside.
export const storeMusicBrainzGenres = (
  id: string,
  musicBrainzGenres: string[],
  at: Date,
) =>
  ArtistModel.updateOne(
    { id },
    [
      {
        $set: {
          spotifyGenres: { $ifNull: ["$spotifyGenres", "$genres"] },
          musicBrainzGenres: { $literal: musicBrainzGenres },
          genresLookedUpAt: at,
        },
      },
      { $set: { genres: shownGenres } },
    ],
    { updatePipeline: true },
  );
