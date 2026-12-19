import { z } from "zod";

export function toBoolean(str: unknown) {
  if (typeof str === "boolean") {
    return str;
  }
  return str != null ? (str as string).toLowerCase() === "true" : undefined;
}

export function toNumber(str: unknown) {
  if (typeof str === "number") {
    return str;
  }
  return str ? parseFloat(str as string) : undefined;
}

export function toDate(str: unknown) {
  return str ? new Date(str as string) : undefined;
}

// The items of a list shown first, all of them without a limit
export const listLimit = {
  limit: z.preprocess(toNumber, z.number().int().min(1).optional()),
};

// A page of the listens of an artist, an album or a song: 20 at most, sorted
// by their date or the time they lasted, of one month only when one is asked,
// "YYYY-MM".
export const itemListensSchema = z.object({
  number: z.preprocess(toNumber, z.number().int().min(1).max(20)),
  offset: z.preprocess(toNumber, z.number().int().min(0)),
  sort: z.enum(["date", "duration"]).default("date"),
  order: z.enum(["asc", "desc"]).default("desc"),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
});
