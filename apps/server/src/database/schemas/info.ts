import { Schema, Types } from "mongoose";

export interface Infos {
  owner: Types.ObjectId;
  id: string;
  albumId: string;
  primaryArtistId: string;
  artistIds: string[];
  durationMs: number;
  played_at: Date;
  // Why the listen counts nowhere: its main artist is blacklisted, though
  // their own page still counts it, or the account removed it.
  blacklistedBy?: ("artist" | "listen")[];
}

// The listens the account removed.
export const removed = { blacklistedBy: "listen" as const };

// Leaves out the listens the account removed, for the queries that count the
// listens of a blacklisted artist. Those that leave out every blacklisted
// listen leave them out already.
export const notRemoved = { blacklistedBy: { $ne: removed.blacklistedBy } };

// The stage of an update that lets a listen left without a reason to count
// nowhere count again.
export const unsetEmptyBlacklistedBy = {
  $set: {
    blacklistedBy: {
      $cond: [
        { $eq: [{ $size: { $ifNull: ["$blacklistedBy", []] } }, 0] },
        "$$REMOVE",
        "$blacklistedBy",
      ],
    },
  },
};

export const InfosSchema = new Schema<Infos>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User" },

    id: { type: String, index: true },
    albumId: { type: String, index: true },
    primaryArtistId: { type: String, index: true },
    artistIds: { type: [String], index: true },

    durationMs: { type: Number },

    played_at: { type: Date, index: true },
    blacklistedBy: {
      type: [String],
      enum: ["artist", "listen"],
      required: false,
      default: undefined,
    },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

InfosSchema.virtual("track", {
  ref: "Track",
  localField: "id",
  foreignField: "id",
  justOne: true,
});

InfosSchema.virtual("album", {
  ref: "Album",
  localField: "albumId",
  foreignField: "id",
  justOne: true,
});

InfosSchema.virtual("artist", {
  ref: "Artist",
  localField: "primaryArtistId",
  foreignField: "id",
  justOne: true,
});
