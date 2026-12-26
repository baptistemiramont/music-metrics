import { GlobalPreferences } from "@music-metrics/contract";

import { GlobalPreferencesModel } from "../Models";

export const getGlobalPreferences = () => GlobalPreferencesModel.findOne();

export const updateGlobalPreferences = (
  modifications: Partial<GlobalPreferences> = {},
) => GlobalPreferencesModel.findOneAndUpdate({}, modifications, { new: true });
