import { Schema, Types } from "mongoose";

export type DarkModeType = "follow" | "dark" | "light";

// The language of the interface, or "follow" for the browser's
export const LANGUAGE_SETTINGS = ["follow", "en", "fr"] as const;
export type LanguageSettingType = (typeof LANGUAGE_SETTINGS)[number];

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
    blacklistedArtists: string[];
  };
  lastImport: string | null;
  publicToken: string | null;
  firstListenedAt?: Date;
  // The artists the user told Spotify not to play, as the last account data
  // imported lists them: they still count in the statistics.
  bannedArtists: string[];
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
      timezone: { type: String, default: undefined, required: false },
      dateFormat: { type: String, required: true },
    },
    lastImport: { type: String, default: null },
    publicToken: { type: String, default: null, index: true },
    firstListenedAt: { type: Date },
    bannedArtists: [{ type: String }],
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);
