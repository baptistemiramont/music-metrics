import { Schema } from "mongoose";

import { DEFAULT_REQUEST_BUDGET } from "../../tools/apis/budget";

export interface GlobalPreferences {
  allowRegistrations: boolean;
  allowAffinity: boolean;
  // The requests to Spotify the instance may send over the last 24 hours
  requestBudget: number;
}

export const GlobalPreferencesSchema = new Schema<GlobalPreferences>({
  allowRegistrations: { type: Boolean, default: true },
  allowAffinity: { type: Boolean, default: true },
  requestBudget: { type: Number, default: DEFAULT_REQUEST_BUDGET },
});
