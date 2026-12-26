import { RecapAnswer } from "@music-metrics/contract";
import { get, post } from "./http";

export const recapApi = {
  getRecap: (year: number | undefined) =>
    get<RecapAnswer>("/spotify/recap", year === undefined ? {} : { year }),
  generateRecap: (year: number) =>
    post<RecapAnswer>(`/spotify/recap/${year}/generate`),
};
