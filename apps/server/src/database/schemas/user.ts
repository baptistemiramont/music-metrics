import { Schema, Types } from "mongoose";

export type DarkModeType = "follow" | "dark" | "light";

// The language of the interface, or "follow" for the browser's
export const LANGUAGE_SETTINGS = ["follow", "en", "fr"] as const;
export type LanguageSettingType = (typeof LANGUAGE_SETTINGS)[number];

// The day the weeks of the statistics start on
export const FIRST_DAYS_OF_WEEK = ["monday", "sunday"] as const;
export type FirstDayOfWeek = (typeof FIRST_DAYS_OF_WEEK)[number];

// What the account is notified of, each of which it can mute
export const NOTIFICATION_KINDS = ["week", "recap", "service"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export interface User {
  _id: Types.ObjectId;
  username: string;
  admin: boolean;
  spotifyId: string | null;
  expiresIn: number;
  accessToken: string | null;
  refreshToken: string | null;
  lastTimestamp: number;
  settings: {
    historyLine: boolean;
    preferredStatsPeriod: string;
    nbElements: number;
    metricUsed: "number" | "duration";
    darkMode: DarkModeType;
    language: LanguageSettingType;
    timezone: string | undefined;
    dateFormat: string;
    firstDayOfWeek: FirstDayOfWeek;
    blacklistedArtists: string[];
    mutedNotifications: NotificationKind[];
  };
  lastImport: string | null;
  publicToken: string | null;
  firstListenedAt?: Date;
  // The artists the user told Spotify not to play, as the last account data
  // imported lists them: they still count in the statistics.
  bannedArtists: string[];
  // What it was last notified of, never to be notified of it twice
  notified?: {
    // The first day of the week after the one told, "YYYY-MM-DD"
    week?: string;
    // The recap year whose opening was told
    recap?: number;
    // Set while Spotify refuses the account
    refused?: boolean;
  };
}

export const UserSchema = new Schema<User>(
  {
    username: { type: String, required: true },
    admin: { type: Boolean, default: false },
    spotifyId: { type: String, required: true, unique: true, index: true },
    expiresIn: { type: Number, default: 0 },
    accessToken: { type: String, default: null },
    refreshToken: { type: String, default: null },
    lastTimestamp: { type: Number, default: 0 },
    settings: {
      historyLine: { type: Boolean, default: true },
      preferredStatsPeriod: { type: String, default: "day" },
      nbElements: { type: Number, default: 10 },
      metricUsed: {
        type: String,
        enum: ["number", "duration"],
        default: "number",
      },
      darkMode: {
        type: String,
        enum: ["follow", "dark", "light"],
        default: "follow",
      },
      language: { type: String, enum: LANGUAGE_SETTINGS, default: "follow" },
      blacklistedArtists: [{ type: String }],
      mutedNotifications: [{ type: String, enum: NOTIFICATION_KINDS }],
      timezone: { type: String, default: undefined, required: false },
      dateFormat: { type: String, required: true },
      firstDayOfWeek: {
        type: String,
        enum: FIRST_DAYS_OF_WEEK,
        default: "monday",
      },
    },
    lastImport: { type: String, default: null },
    publicToken: { type: String, default: null, index: true },
    firstListenedAt: { type: Date },
    bannedArtists: [{ type: String }],
    notified: {
      week: { type: String },
      recap: { type: Number },
      refused: { type: Boolean },
    },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);
