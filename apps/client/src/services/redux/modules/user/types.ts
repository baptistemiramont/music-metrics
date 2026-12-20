import { Interval } from "../../../intervals";
import { LanguageSetting } from "../../../language";
import { FirstDayOfWeek } from "../../../week";

export type DarkModeType = "light" | "dark" | "follow";
export interface User {
  username: string;
  admin: boolean;
  _id: string;
  id: string;
  expiresIn: number;
  accessToken: string;
  refreshToken: string;
  lastTimestamp: number;
  settings: {
    historyLine: boolean;
    preferredStatsPeriod: string;
    nbElements: number;
    metricUsed: "number" | "duration";
    darkMode: DarkModeType;
    // Missing from an account made before there was a choice
    language: LanguageSetting | undefined;
    timezone: string | null | undefined;
    dateFormat: string;
    // Missing from an account made before there was a choice
    firstDayOfWeek: FirstDayOfWeek | undefined;
    blacklistedArtists: string[] | undefined;
  };
  publicToken: string | null;
  firstListenedAt: string;
  // The artists the user told Spotify not to play, which still count.
  bannedArtists: string[] | undefined;
  isGuest: boolean;
}

export interface ReduxPresetIntervalDetail {
  type: "preset";
  index: number;
}

export interface ReduxCustomIntervalDetail {
  type: "custom";
  interval: Interval;
}

export interface ReduxUserBasedIntervalDetails {
  type: "userbased";
  index: number;
}

export type ReduxIntervalDetail =
  | ReduxPresetIntervalDetail
  | ReduxCustomIntervalDetail
  | ReduxUserBasedIntervalDetails;
