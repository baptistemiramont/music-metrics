import { OnThisDay } from "@music-metrics/contract";
import { get } from "./http";

export const onThisDayApi = {
  getOnThisDay: () => get<OnThisDay>("/spotify/on-this-day"),
};
