import { GlobalPreferences } from "@music-metrics/contract";
import { Request } from "express";

import { User } from "../database/schemas/user";
import { SpotifyAPI } from "./apis/spotifyApi";

export interface MountedRequest extends Request {
  mountPath: string;
}

export interface GlobalPreferencesRequest extends Request {
  globalPreferences: GlobalPreferences;
}

export interface LoggedRequest extends Request {
  user: User;
}

export interface OptionalLoggedRequest extends Request {
  // The id beside the one of the database, which Mongoose adds
  user: (User & { id: string }) | null;
}

export interface SpotifyRequest extends Request {
  client: SpotifyAPI;
}

export type Unpack<T> = T extends (infer U)[] ? U : T;
