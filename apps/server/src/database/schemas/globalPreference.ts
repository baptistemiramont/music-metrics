import { GlobalPreferences } from "@music-metrics/contract";
import { Schema } from "mongoose";

import { DEFAULT_REQUEST_BUDGET } from "../../tools/apis/budget";

export const GlobalPreferencesSchema = new Schema<GlobalPreferences>({
  allowRegistrations: { type: Boolean, default: true },
  allowAffinity: { type: Boolean, default: true },
  requestBudget: { type: Number, default: DEFAULT_REQUEST_BUDGET },
});
