import {
  REQUEST_SOURCES,
  RequestCounts,
  RequestSource,
} from "@music-metrics/contract";

import {
  BACKGROUND_SOURCES,
  BUDGET_RESUME_ROOM,
  BudgetUsage,
  DAY_MS,
  DEFAULT_REQUEST_BUDGET,
} from "../../tools/apis/budget";
import { SentRequest } from "../../tools/apis/requestSource";
import { logger } from "../../tools/logger";
import {
  GlobalPreferencesModel,
  SpotifyLimitModel,
  SpotifyRequestMinuteModel,
} from "../Models";
import { SpotifyRequestMinute } from "../schemas/spotifyRequests";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const WEEK_MS = 7 * DAY_MS;
// Rate limits of a source on an endpoint this close to each other are one
const LIMITS_APART_MS = 5 * MINUTE_MS;

const minuteOf = (date: Date) =>
  new Date(Math.floor(date.getTime() / MINUTE_MS) * MINUTE_MS);

async function writeRequest(request: SentRequest) {
  await SpotifyRequestMinuteModel.updateOne(
    { minute: minuteOf(request.sentAt) },
    { $inc: { [`sources.${request.source}`]: 1 } },
    { upsert: true },
  );
  if (request.outcome !== "rateLimited" && request.outcome !== "quota") {
    return;
  }
  const { source, endpoint, sentAt, retryAfterMs, until } = request;
  if (request.outcome === "rateLimited") {
    const grouped = await SpotifyLimitModel.updateOne(
      {
        kind: "rateLimited",
        source,
        endpoint,
        lastAt: { $gte: new Date(sentAt.getTime() - LIMITS_APART_MS) },
        at: { $lte: new Date(sentAt.getTime() + LIMITS_APART_MS) },
      },
      {
        $inc: { count: 1 },
        $min: { at: sentAt },
        $max: { lastAt: sentAt },
        $set: { retryAfterMs },
      },
    );
    if (grouped.matchedCount > 0) {
      return;
    }
  }
  await SpotifyLimitModel.create({
    kind: request.outcome,
    source,
    endpoint,
    at: sentAt,
    lastAt: sentAt,
    retryAfterMs,
    until,
  });
}

// One at a time, in the order sent: two rate limits close together would
// otherwise both find no limit to join, and two requests of a new minute
// both create it
let writes: Promise<unknown> = Promise.resolve();

// Never throws: counting must not hold up nor fail a request
export const recordSpotifyRequest = (request: SentRequest) => {
  writes = writes
    .then(() => writeRequest(request))
    .catch((error) =>
      logger.warn(
        `Could not count a request to Spotify: ${error instanceof Error ? error.message : error}`,
      ),
    );
  return writes;
};

const getRequestBudget = async () =>
  (await GlobalPreferencesModel.findOne())?.requestBudget ??
  DEFAULT_REQUEST_BUDGET;

const totalOf = (
  minute: SpotifyRequestMinute,
  sources: readonly RequestSource[] = REQUEST_SOURCES,
) => sources.reduce((sum, source) => sum + (minute.sources[source] ?? 0), 0);

// The minutes that may hold requests of the last windowMs: a minute leaves
// the window once it is over that long ago
const within = (minutes: SpotifyRequestMinute[], now: Date, windowMs: number) =>
  minutes.filter(
    ({ minute }) => minute.getTime() + MINUTE_MS > now.getTime() - windowMs,
  );

const minutesWithin = (now: Date, windowMs: number) =>
  SpotifyRequestMinuteModel.find({
    minute: { $gt: new Date(now.getTime() - windowMs - MINUTE_MS), $lte: now },
  }).lean();

function budgetUsageOf(
  minutes: SpotifyRequestMinute[],
  now: Date,
  budget: number,
): BudgetUsage {
  // The oldest first
  const lastDay = within(minutes, now, DAY_MS).sort(
    (a, b) => a.minute.getTime() - b.minute.getTime(),
  );
  const used = lastDay.reduce((sum, minute) => sum + totalOf(minute), 0);
  const background = lastDay.reduce(
    (sum, minute) => sum + totalOf(minute, BACKGROUND_SOURCES),
    0,
  );
  let freedAt: Date | null = null;
  let left = used;
  for (const minute of lastDay) {
    if (left <= budget - BUDGET_RESUME_ROOM) {
      break;
    }
    left -= totalOf(minute);
    freedAt = new Date(minute.minute.getTime() + DAY_MS + MINUTE_MS);
  }
  return { budget, used, background, freedAt };
}

// How the requests of the last 24 hours stand against the budget, which the
// imports and the ISRC lookups read before each of their requests
export async function getBudgetUsage(now = new Date()) {
  const [minutes, budget] = await Promise.all([
    minutesWithin(now, DAY_MS),
    getRequestBudget(),
  ]);
  return budgetUsageOf(minutes, now, budget);
}

// The requests sent Spotify over the last hour, 24 hours and 7 days, by
// source, the limits they met over the 7 days, and the budget
export async function getSpotifyRequests(now = new Date()) {
  const [minutes, budget, limits] = await Promise.all([
    minutesWithin(now, WEEK_MS),
    getRequestBudget(),
    SpotifyLimitModel.find(
      { lastAt: { $gt: new Date(now.getTime() - WEEK_MS) } },
      { _id: 0, __v: 0 },
    )
      .sort({ lastAt: -1 })
      .lean(),
  ]);
  const countOver = (windowMs: number, sources?: readonly RequestSource[]) =>
    within(minutes, now, windowMs).reduce(
      (sum, minute) => sum + totalOf(minute, sources),
      0,
    );
  const windows = (sources?: readonly RequestSource[]) => ({
    hour: countOver(HOUR_MS, sources),
    day: countOver(DAY_MS, sources),
    week: countOver(WEEK_MS, sources),
  });
  const { used, freedAt } = budgetUsageOf(minutes, now, budget);
  return {
    sources: Object.fromEntries(
      REQUEST_SOURCES.map((source) => [source, windows([source])]),
    ) as Record<RequestSource, RequestCounts>,
    total: windows(),
    budget: { budget, used, freedAt },
    limits,
  };
}
