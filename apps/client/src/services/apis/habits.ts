import {
  CountedList,
  CurrentStreak,
  HooksOfPeriod,
  ListeningDays,
  PartArtist,
  PartList,
  PartOfDay,
  PartOfDayListening,
  PartSong,
  Timesplit,
  TypicalWeek,
  VarietyStep,
} from "@music-metrics/contract";
import { get } from "./http";

export const habitsApi = {
  getListeningDays: (start: Date, end: Date) =>
    get<ListeningDays>("/spotify/habits/days", { start, end }),
  getCurrentStreak: () => get<CurrentStreak>("/spotify/habits/streak"),
  getTypicalWeek: (start: Date, end: Date) =>
    get<TypicalWeek>("/spotify/habits/week", { start, end }),
  getPartsOfDay: (start: Date, end: Date) =>
    get<PartOfDayListening[]>("/spotify/habits/parts_of_day", { start, end }),
  getPartOfDay: (
    start: Date,
    end: Date,
    part: PartOfDay,
    type: PartList,
    limit?: number,
  ) =>
    get<CountedList<PartSong | PartArtist>>(
      `/spotify/habits/parts_of_day/${part}/${type}`,
      { start, end, limit },
    ),
  getVariety: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<VarietyStep[]>("/spotify/habits/variety", { start, end, timeSplit }),
  getHooksOfPeriod: (start: Date, end: Date) =>
    get<HooksOfPeriod>("/spotify/habits/hooks", { start, end }),
};
