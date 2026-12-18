import { ArtistModel } from "../Models";
import { findSearchHits } from "./searchHits";

// The column a list is sorted by, which way, the text its items are searched
// for and the genre they are narrowed to.
export interface ListOrder<S extends string = string> {
  sort: S;
  order: "asc" | "desc";
  search?: string;
  genre?: string;
}

// What a list is narrowed to: the hits of its search, and the artists of its
// genre, the main artists of the songs, listens and albums it keeps, or the
// artists it keeps.
export const findNarrowing = ({
  search,
  genre,
}: Pick<ListOrder, "search" | "genre">) =>
  Promise.all([
    search ? findSearchHits(search) : undefined,
    genre
      ? ArtistModel.find({ genres: genre }, { id: 1 })
          .lean()
          .then((artists) => artists.map(({ id }) => id))
      : undefined,
  ]);

// The way a list is sorted, as a sort stage reads it.
export const direction = (order: ListOrder["order"]) =>
  order === "asc" ? 1 : -1;
