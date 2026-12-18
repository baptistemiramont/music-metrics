export type Order = "asc" | "desc";

// The columns a list is sorted by, each with the way it sorts first: the
// best, the longest or the latest first, the names from A. The first one
// sorts the list by default.
export type Columns<S extends string> = Record<S, Order>;

// The column a list is sorted by, and which way.
export interface Sorting<S extends string = string> {
  sort: S;
  order: Order;
}

// The order a list is shown in, the text its items are searched for and the
// genre they are narrowed to.
export interface ListOrder<S extends string = string> extends Sorting<S> {
  search: string;
  genre: string;
}

const isOrder = (order: string | null): order is Order =>
  order === "asc" || order === "desc";

// The sorting of a list once a column is clicked: the other way when the list
// is already sorted by it, otherwise the way it sorts first.
export function sortByColumn<S extends string>(
  current: Sorting<S>,
  column: S,
  columns: Columns<S>,
): Sorting<S> {
  if (current.sort === column) {
    return { sort: column, order: current.order === "asc" ? "desc" : "asc" };
  }
  return { sort: column, order: columns[column] };
}

// The order of a list as its address gives it, by default where it gives
// none or one the list does not know.
export function readListOrder<S extends string>(
  query: URLSearchParams,
  columns: Columns<S>,
): ListOrder<S> {
  const known = Object.keys(columns) as S[];
  const asked = query.get("sort");
  const sort = known.find((column) => column === asked) ?? known[0]!;
  const order = query.get("order");
  return {
    sort,
    order: isOrder(order) ? order : columns[sort],
    search: query.get("q") ?? "",
    genre: query.get("genre") ?? "",
  };
}

// The address of a list once some of its parameters change: an empty value
// takes its parameter out, and the other parameters, a public token among
// them, stay.
export function changeAddress(
  query: URLSearchParams,
  changes: Record<string, string>,
): URLSearchParams {
  const next = new URLSearchParams(query);
  Object.entries(changes).forEach(([key, value]) => {
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
  });
  return next;
}

// The columns of each list, as the server sorts them.
export const topSongColumns = {
  rank: "asc",
  name: "asc",
  album: "asc",
  duration: "desc",
  count: "desc",
  total: "desc",
} satisfies Columns<string>;

export const topArtistColumns = {
  rank: "asc",
  name: "asc",
  genres: "asc",
  count: "desc",
  total: "desc",
} satisfies Columns<string>;

export const topAlbumColumns = {
  rank: "asc",
  name: "asc",
  count: "desc",
  total: "desc",
} satisfies Columns<string>;

export const historyColumns = {
  date: "desc",
  duration: "desc",
} satisfies Columns<string>;
