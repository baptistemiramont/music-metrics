import {
  CountedList,
  SpokenKind,
  SpokenPlay,
  SpokenSummary,
  SpokenTitle,
} from "@music-metrics/contract";
import { get } from "./http";

// The first ones of a list of a period, or all of them
const list =
  <Item>(path: "titles" | "plays") =>
  (kind: SpokenKind, start: Date, end: Date, limit?: number) =>
    get<CountedList<Item>>(`/spotify/spoken/${kind}/${path}`, {
      start,
      end,
      limit,
    });

export const spokenApi = {
  getSpokenSummary: (kind: SpokenKind, start: Date, end: Date) =>
    get<SpokenSummary>(`/spotify/spoken/${kind}`, { start, end }),
  getSpokenTitles: list<SpokenTitle>("titles"),
  getSpokenPlays: list<SpokenPlay>("plays"),
};
