import {
  CountedList,
  DiveOfPeriod,
  ExplorationStep,
  HookedSong,
  LastingDiscoveries,
  LateDiscovery,
  NewArtist,
  NewSongs,
  Release,
  Returns,
  Timesplit,
} from "@music-metrics/contract";
import { get } from "./http";

const list =
  <L>(path: string) =>
  (start: Date, end: Date, limit?: number) =>
    get<L>(`/spotify/discoveries/${path}`, { start, end, limit });

export const discoveriesApi = {
  getNewSongs: list<NewSongs>("songs"),
  getNewArtists: list<CountedList<NewArtist>>("artists"),
  getReturns: list<Returns>("returns"),
  getHookedSongs: list<CountedList<HookedSong>>("hooked"),
  getDeepDives: list<CountedList<DiveOfPeriod>>("dives"),
  getReleases: list<CountedList<Release>>("releases"),
  getLateDiscoveries: list<CountedList<LateDiscovery>>("late"),
  getLastingDiscoveries: list<LastingDiscoveries>("lasting"),
  getExploration: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<ExplorationStep[]>("/spotify/discoveries/exploration", {
      start,
      end,
      timeSplit,
    }),
};
