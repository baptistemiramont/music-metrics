import { Recap as RecapAnswered } from "@music-metrics/contract";
import { Schema, Types } from "mongoose";

import { Sendable } from "../../tools/answer";

// A recap as the server holds it, the one the client reads but for its dates
// and the ids of the database.
export type Recap = Sendable<RecapAnswered>;
export type RecapTopItem = Recap["tops"]["songs"][number];
export type RecapLeftItem = NonNullable<Recap["leftTops"]>["songs"][number];
export type RecapDiscovery = Recap["discoveries"]["songs"][number];

// A recap as it was generated: it counts the listens known then, until it is
// generated again.
export interface StoredRecap {
  owner: Types.ObjectId;
  year: number;
  generatedAt: Date;
  recap: Recap;
}

export const RecapSchema = new Schema<StoredRecap>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    year: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
    recap: { type: Schema.Types.Mixed, required: true },
  },
  { minimize: false },
);

RecapSchema.index({ owner: 1, year: 1 }, { unique: true });
