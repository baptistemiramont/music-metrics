import { PipelineStage } from "mongoose";

import { UNIDENTIFIED_LOCAL_ID } from "../../tools/localFiles";
import { User } from "../schemas/user";
import { SearchHits } from "./searchHits";
import { folded, perCreditedArtist, unrankedArtists } from "./statsTools";

// The order of the items of a top by a column: the stages that give each
// item the key it is sorted by, when its counts do not hold it, and the sort
// by that key one way or the other, the items tied left at their rank.
export interface ColumnSort {
  stages?: PipelineStage.FacetPipelineStage[];
  by: (order: 1 | -1) => Record<string, 1 | -1>;
}

export const byCounts = {
  rank: { by: (order) => ({ rank: order }) },
  count: { by: (order) => ({ count: order, rank: 1 }) },
  total: { by: (order) => ({ duration_ms: order, rank: 1 }) },
} satisfies Record<string, ColumnSort>;

// The document this field of the item names, as "sortedBy", with the field
// the item is sorted by.
const sortedBy = (
  from: string,
  localField: string,
  field: string,
): PipelineStage.FacetPipelineStage => ({
  $lookup: {
    from,
    localField,
    foreignField: "id",
    as: "sortedBy",
    pipeline: [{ $project: { [field]: 1 } }],
  },
});

// By a field of the document this field of the item names: its name, folded
// to sort it whatever its case and accents, or its value as it is.
const byNamed = (
  from: string,
  localField: string,
  field = "name",
  key: (value: unknown) => unknown = folded,
): ColumnSort => ({
  stages: [
    sortedBy(from, localField, field),
    { $set: { sortKey: key({ $first: `$sortedBy.${field}` }) } },
    { $unset: "sortedBy" },
  ],
  by: (order) => ({ sortKey: order, rank: 1 }),
});

export type ItemType = {
  field: string;
  collection: string;
  // The stages that turn the listens into rows to count: none, but one row per
  // credited artist for the artists.
  rows: readonly PipelineStage[];
  // The field of the artist named beside an item of a ranking.
  artistField: string;
  // The items that rank nowhere for the account.
  unranked: (user: User) => string[];
  // The columns a top of these items is sorted by.
  sorts: Record<string, ColumnSort>;
  // The items of a top that a search keeps, by what it hits.
  searched: (hits: SearchHits) => PipelineStage.Match;
  // The field of a row that holds the artist whose genres it is of: the artist
  // it names, or the artist it is.
  genreArtistField: string;
};

const unidentified = () => [UNIDENTIFIED_LOCAL_ID];

export const ItemType = {
  track: {
    field: "$id",
    collection: "tracks",
    rows: [],
    artistField: "$primaryArtistId",
    unranked: unidentified,
    // The album of a song is the one its row names: the listened album of its
    // first listen.
    sorts: {
      ...byCounts,
      name: byNamed("tracks", "_id"),
      album: byNamed("albums", "albumId"),
      duration: byNamed("tracks", "_id", "duration_ms", (value) => value),
    },
    searched: ({ songs, albums }) => ({
      $match: { $or: [{ _id: { $in: songs } }, { albumId: { $in: albums } }] },
    }),
    genreArtistField: "artistId",
  },
  album: {
    field: "$albumId",
    collection: "albums",
    rows: [],
    artistField: "$primaryArtistId",
    unranked: unidentified,
    sorts: { ...byCounts, name: byNamed("albums", "_id") },
    // By their name, or by an artist: one of their own or the one their row
    // names.
    searched: ({ albums, albumsOfArtists, artists }) => ({
      $match: {
        $or: [
          { _id: { $in: [...albums, ...albumsOfArtists] } },
          { artistId: { $in: artists } },
        ],
      },
    }),
    genreArtistField: "artistId",
  },
  artist: {
    field: "$artistIds",
    collection: "artists",
    rows: perCreditedArtist,
    artistField: "$artistIds",
    unranked: unrankedArtists,
    sorts: {
      ...byCounts,
      name: byNamed("artists", "_id"),
      // By their genres as their row lists them, the artists without one
      // last, whichever way the others go.
      genres: {
        stages: [
          sortedBy("artists", "_id", "genres"),
          {
            $set: {
              sortGenres: { $ifNull: [{ $first: "$sortedBy.genres" }, []] },
            },
          },
          {
            $set: {
              sortKey: folded({
                $reduce: {
                  input: "$sortGenres",
                  initialValue: "",
                  in: {
                    $concat: [
                      "$$value",
                      { $cond: [{ $eq: ["$$value", ""] }, "", ", "] },
                      "$$this",
                    ],
                  },
                },
              }),
              sortLast: { $eq: [{ $size: "$sortGenres" }, 0] },
            },
          },
          { $unset: ["sortedBy", "sortGenres"] },
        ],
        by: (order) => ({ sortLast: 1, sortKey: order, rank: 1 }),
      },
    },
    searched: ({ artists, artistsOfGenres }) => ({
      $match: { _id: { $in: [...artists, ...artistsOfGenres] } },
    }),
    genreArtistField: "_id",
  },
} as const satisfies Record<string, ItemType>;
