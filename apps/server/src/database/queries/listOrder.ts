// The column a list is sorted by, which way, and the text its items are
// searched for.
export interface ListOrder<S extends string = string> {
  sort: S;
  order: "asc" | "desc";
  search?: string;
}

// The way a list is sorted, as a sort stage reads it.
export const direction = (order: ListOrder["order"]) =>
  order === "asc" ? 1 : -1;
