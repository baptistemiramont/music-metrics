import { Schema } from "mongoose";

import { WAIT_REASONS } from "../../tools/apis/heldBack";
import { ImporterState } from "../../tools/importers/types";

export const ImporterStateSchema = new Schema<ImporterState>(
  {
    type: { type: String, required: true },
    total: { type: Number, required: true },
    current: { type: Number, default: 0 },
    metadata: {},
    period: {
      type: new Schema({ start: Date, end: Date }, { _id: false }),
      required: false,
    },
    lookups: {
      type: new Schema({ done: Number, total: Number }, { _id: false }),
      required: false,
    },
    quotaWaitUntil: { type: Date, required: false },
    waitReason: { type: String, enum: WAIT_REASONS, required: false },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["progress", "paused", "success", "failure", "failure-removed"],
      default: "progress",
    },
  },
  { timestamps: true },
);
