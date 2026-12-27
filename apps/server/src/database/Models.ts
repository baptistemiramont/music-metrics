import { model } from "mongoose";

import { AlbumSchema } from "./schemas/album";
import { ArtistSchema } from "./schemas/artist";
import { GlobalPreferencesSchema } from "./schemas/globalPreference";
import { ImporterStateSchema } from "./schemas/import";
import { InfosSchema } from "./schemas/info";
import { MigrationSchema } from "./schemas/migration";
import { NotifiedDeviceSchema } from "./schemas/notifiedDevice";
import { PrivateDataSchema } from "./schemas/privateData";
import { RecapSchema } from "./schemas/recap";
import { SpokenPlaySchema, SpokenTitleSchema } from "./schemas/spoken";
import {
  SpotifyLimitSchema,
  SpotifyRequestMinuteSchema,
} from "./schemas/spotifyRequests";
import { TrackSchema } from "./schemas/track";
import { UserSchema } from "./schemas/user";
import {
  IsrcLookupSchema,
  VersionMergeJobSchema,
} from "./schemas/versionMerge";

export const UserModel = model("User", UserSchema);
export const InfosModel = model("Infos", InfosSchema);
export const ArtistModel = model("Artist", ArtistSchema);
export const AlbumModel = model("Album", AlbumSchema);
export const TrackModel = model("Track", TrackSchema);
export const MigrationModel = model("Migration", MigrationSchema);
export const GlobalPreferencesModel = model(
  "GlobalPreference",
  GlobalPreferencesSchema,
);
export const ImporterStateModel = model("ImporterState", ImporterStateSchema);
export const NotifiedDeviceModel = model(
  "NotifiedDevice",
  NotifiedDeviceSchema,
);
export const PrivateDataModel = model("PrivateData", PrivateDataSchema);
export const RecapModel = model("Recap", RecapSchema);
export const SpokenPlayModel = model("SpokenPlay", SpokenPlaySchema);
export const SpokenTitleModel = model("SpokenTitle", SpokenTitleSchema);
export const IsrcLookupModel = model("IsrcLookup", IsrcLookupSchema);
export const VersionMergeJobModel = model(
  "VersionMergeJob",
  VersionMergeJobSchema,
);
export const SpotifyRequestMinuteModel = model(
  "SpotifyRequestMinute",
  SpotifyRequestMinuteSchema,
);
export const SpotifyLimitModel = model("SpotifyLimit", SpotifyLimitSchema);
