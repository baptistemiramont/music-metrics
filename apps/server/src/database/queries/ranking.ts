import { Listened, RankedBy } from "../schemas/recap";
import { User } from "../schemas/user";

// What the tops and the moments rank by, as the tops of the app do.
export const rankedByOf = (user: User): RankedBy =>
  user.settings.metricUsed === "number" ? "number" : "duration";

// The field of a slice its rank reads
export const measuredField = (rankedBy: RankedBy): keyof Listened =>
  rankedBy === "number" ? "listens" : "durationMs";

export const measured = (rankedBy: RankedBy, slice: Listened) =>
  slice[measuredField(rankedBy)];

// The slice listened the most, the earliest of those tied.
export function most<Slice extends Listened>(
  slices: Slice[],
  rankedBy: RankedBy,
) {
  return slices.reduce<Slice | null>(
    (best, slice) =>
      !best || measured(rankedBy, slice) > measured(rankedBy, best)
        ? slice
        : best,
    null,
  );
}
