import { Language, LANGUAGES } from "@music-metrics/contract";
import { Schema, Types } from "mongoose";

// A browser or an installed app an account turned the notifications on in,
// with what its push service gave to reach it.
export interface NotifiedDevice {
  owner: Types.ObjectId;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  // The one it shows the interface in, for an account that follows it
  language: Language;
}

export const NotifiedDeviceSchema = new Schema<NotifiedDevice>({
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  language: { type: String, enum: LANGUAGES, required: true },
});
