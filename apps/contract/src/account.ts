import type { Instant } from "./common.ts";

// The languages of the interface
export const LANGUAGES = ["en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];
// The language chosen in the settings, or "follow" for the browser's
export const LANGUAGE_SETTINGS = ["follow", ...LANGUAGES] as const;
export type LanguageSetting = (typeof LANGUAGE_SETTINGS)[number];

// The day the weeks of the statistics start on
export const FIRST_DAYS_OF_WEEK = ["monday", "sunday"] as const;
export type FirstDayOfWeek = (typeof FIRST_DAYS_OF_WEEK)[number];

// What the account is notified of, each of which it can mute
export const NOTIFICATION_KINDS = ["week", "recap", "service"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export type DarkModeType = "follow" | "dark" | "light";

export interface UserSettings {
  historyLine: boolean;
  preferredStatsPeriod: string;
  nbElements: number;
  metricUsed: "number" | "duration";
  darkMode: DarkModeType;
  // Missing from an account made before there was a choice
  language?: LanguageSetting;
  timezone?: string | null;
  dateFormat: string;
  // Missing from an account made before there was a choice
  firstDayOfWeek?: FirstDayOfWeek;
  blacklistedArtists?: string[];
  // Missing from an account made before there were notifications
  mutedNotifications?: NotificationKind[];
}

// The account, without the tokens Spotify gave for it, which never leave the
// server
export interface Account {
  _id: string;
  id: string;
  username: string;
  admin: boolean;
  settings: UserSettings;
  publicToken: string | null;
  // Missing until its first listen
  firstListenedAt?: Instant;
  // The artists the user told Spotify not to play, which still count.
  bannedArtists?: string[];
}

export type Me = { status: true; user: Account } | { status: false };

// The account of Spotify, as the server passes it on
export interface SpotifyMe {
  id: string;
  display_name: string;
  email: string;
  product: string;
}

export interface NotificationKey {
  publicKey: string;
}
