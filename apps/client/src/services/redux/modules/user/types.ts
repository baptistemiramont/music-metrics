import { Interval } from "../../../intervals";
import { LanguageSetting } from "../../../language";
import { FirstDayOfWeek } from "../../../week";

// What the account is notified of, each of which it can mute
export const NOTIFICATION_KINDS = ["week", "recap", "service"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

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
    // Missing from an account made before there were notifications
    mutedNotifications: NotificationKind[] | undefined;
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
