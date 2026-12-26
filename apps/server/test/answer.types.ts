// Never run: the typecheck reads it. Each line under a @ts-expect-error must
// be refused, or the typecheck fails for want of an error.
import { Instant } from "@music-metrics/contract";
import { Response } from "express";
import { Types } from "mongoose";

import { answer } from "../src/tools/answer";

interface Listen {
  _id: string;
  day: string;
  played_at: Instant;
  song: { name: string; details: unknown };
  artists?: { name: string }[];
}

// Known fields beside ones named after accounts
interface Shares {
  name: string;
  [ofAccount: string]: unknown;
}

export function answers(res: Response, untyped: any) {
  const listen = {
    _id: new Types.ObjectId(),
    day: "2026-03-06",
    played_at: new Date(),
    song: { name: "Song", details: untyped },
    beside: untyped,
  };

  // A date and an id of the database, as JSON writes them, and an any the
  // contract does not read
  answer<Listen>(res)(listen);
  answer<Listen[]>(res)([listen]);

  // @ts-expect-error an any
  answer<Listen>(res)(untyped);
  // @ts-expect-error a list of any
  answer<Listen[]>(res)([] as any[]);
  // @ts-expect-error an any deep in the answer
  answer<Listen>(res)({ ...listen, song: { name: untyped, details: 1 } });
  // @ts-expect-error an any in a field the answer may miss
  answer<Listen>(res)({ ...listen, artists: [{ name: untyped }] });
  // @ts-expect-error an any in a field told beside an index signature
  answer<Shares>(res)({ name: untyped } as {
    name: any;
    [id: string]: unknown;
  });
  // @ts-expect-error a date where the client reads a day
  answer<Listen>(res)({ ...listen, day: new Date() });
  // @ts-expect-error a field missing
  answer<Listen>(res)({ _id: "1", day: "2026-03-06", played_at: new Date() });
  // @ts-expect-error an answer the contract is not named for
  answer(res)(listen);
}
