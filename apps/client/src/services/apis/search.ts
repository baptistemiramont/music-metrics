import { SearchResults } from "@music-metrics/contract";
import { get } from "./http";

export const searchApi = {
  search: (str: string) => get<SearchResults>(`/search/${str}`),
};
