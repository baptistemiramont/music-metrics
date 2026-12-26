import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
  isValid,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { Account, Timesplit } from "@music-metrics/contract";
import { getAppropriateTimesplitFromRange } from "./date";
import { selectAccounts } from "./redux/modules/admin/selector";
import { selectUser } from "./redux/modules/user/selector";
import { texts } from "./texts";
import { getMinOfArray } from "./tools";
import { getFirstListenedAt } from "./user";
import { weekStartsOn } from "./week";

const now = new Date();
const startOfToday = startOfDay(now);
const startOfThisMonth = startOfMonth(now);
const startOfThisYear = startOfYear(now);

export interface Interval {
  timesplit: Timesplit;
  start: Date;
  end: Date;
}

export interface PresetIntervalDetail {
  type: "preset";
  name: string;
  unit: string;
  interval: Interval;
}

export interface CustomIntervalDetail {
  type: "custom";
  name: "custom";
  interval: Interval;
}

// An account, whose first listen starts its whole history, none yet for one
// that never listened
type Listener = Pick<Account, "firstListenedAt">;

export interface UserBasedIntervalDetails {
  type: "userbased";
  name: string;
  interval: (user: Listener | null) => Interval;
}

export type IntervalDetail =
  | PresetIntervalDetail
  | CustomIntervalDetail
  | UserBasedIntervalDetails;

export type RawIntervalDetail = {
  type: IntervalDetail["type"];
  name: string;
  interval: Interval;
  unit: string;
};

export const presetIntervals = [
  {
    type: "preset",
    name: "Today",
    unit: "day",
    interval: { timesplit: Timesplit.hour, start: startOfToday, end: now },
  },
  {
    type: "preset",
    name: "This week",
    unit: "week",
    // Read each time: the account, and the day its weeks start on, come after
    get interval() {
      const start = startOfWeek(now, { weekStartsOn: weekStartsOn() });
      return { timesplit: Timesplit.day, start, end: now };
    },
  },
  {
    type: "preset",
    name: "This month",
    unit: "month",
    interval: { timesplit: Timesplit.day, start: startOfThisMonth, end: now },
  },
  {
    type: "preset",
    name: "This year",
    unit: "year",
    interval: { timesplit: Timesplit.month, start: startOfThisYear, end: now },
  },
] as const satisfies PresetIntervalDetail[];

// The period the app opens on, when its link names none: this week
export const defaultIntervalDetail = presetIntervals[1];

// The whole listening history of the account, as the period All and the
// profile cover it
export function wholeHistory(user: Listener | null) {
  const start = getFirstListenedAt(
    user?.firstListenedAt ? new Date(user.firstListenedAt) : new Date(2010),
  );
  return {
    timesplit: getAppropriateTimesplitFromRange(start, now),
    start,
    end: now,
  };
}

export const userBasedIntervals: UserBasedIntervalDetails[] = [
  { type: "userbased", name: "All", interval: wholeHistory },
];

export const allIntervals = [...presetIntervals, ...userBasedIntervals];

// The name of a period in the language of the interface, its link keeping the
// English one
export function intervalName({ name }: { name: string }) {
  const names: Record<string, string> = texts().periods;
  return names[name] ?? name;
}

export function getPresetIndexFromIntervalDetail(
  details: PresetIntervalDetail,
) {
  return presetIntervals.findIndex((v) => v.name === details.name);
}

export function getUserBasedIndexFromIntervalDetail(
  details: UserBasedIntervalDetails,
) {
  return userBasedIntervals.findIndex((v) => v.name === details.name);
}

export function getAllIndexFromIntervalDetail(details: IntervalDetail) {
  return allIntervals.findIndex(
    (v) => v.type === details.type && v.name === details.name,
  );
}

export function optimisticGetIntervalDetailFromName(name: string) {
  return allIntervals.find((inter) => inter.name === name);
}

export function getRawIntervalDetail(
  detail: IntervalDetail,
  user: Listener | undefined,
): RawIntervalDetail {
  if (detail.type === "preset") {
    return {
      name: detail.name,
      type: "preset",
      interval: detail.interval,
      unit: detail.unit,
    };
  }
  if (detail.type === "userbased") {
    return {
      name: detail.name,
      type: "userbased",
      interval: detail.interval(user ?? null),
      unit: "period",
    };
  }
  return {
    name: detail.name,
    type: "custom",
    interval: detail.interval,
    unit: "period",
  };
}

export function detailIntervalToQuery(
  interval: IntervalDetail,
  prefix: string,
) {
  // To the millisecond, with the slices its charts are split in: read again,
  // a period chosen by hand ends where it ended and splits the same way.
  if (interval.type === "custom") {
    return {
      [`${prefix}type`]: "custom",
      [`${prefix}start`]: interval.interval.start.toISOString(),
      [`${prefix}end`]: interval.interval.end.toISOString(),
      [`${prefix}split`]: interval.interval.timesplit,
    };
  }
  return { [`${prefix}name`]: interval.name };
}

export function queryToIntervalDetail(
  urlSearchParams: URLSearchParams,
  prefix: string,
): IntervalDetail {
  let toReturn: IntervalDetail | undefined;
  const [type, start, end, name, split] = [
    urlSearchParams.get(`${prefix}type`),
    urlSearchParams.get(`${prefix}start`),
    urlSearchParams.get(`${prefix}end`),
    urlSearchParams.get(`${prefix}name`),
    urlSearchParams.get(`${prefix}split`),
  ];
  try {
    if (type === "custom" && start && end) {
      const dateStart = new Date(start);
      const dateEnd = new Date(end);
      if (isValid(dateStart) && isValid(dateEnd)) {
        // The links written before the split came with it have none.
        const timesplit =
          Object.values(Timesplit).find((t) => t === split) ??
          getAppropriateTimesplitFromRange(dateStart, dateEnd);
        return {
          type: "custom",
          name: "custom",
          interval: { start: dateStart, end: dateEnd, timesplit },
        };
      }
    }
    if (name) {
      toReturn = optimisticGetIntervalDetailFromName(decodeURIComponent(name));
    }
  } catch {
    // Do nothing
  }
  return toReturn ?? defaultIntervalDetail;
}

export function useOldestListenedAtFromUsers(
  userIds: string[],
  prefix: string,
): RawIntervalDetail {
  const user = useSelector(selectUser);
  const users = useSelector(selectAccounts);
  const [query] = useSearchParams();

  const detail = queryToIntervalDetail(query, prefix);

  const filtered = users.filter((us) =>
    [user?._id, ...userIds].includes(us.id),
  );
  const mins = getMinOfArray(filtered, (item) =>
    item.firstListenedAt
      ? new Date(item.firstListenedAt).getTime()
      : Number.POSITIVE_INFINITY,
  );
  const account = filtered[mins?.minIndex ?? 0];
  const accountInterval = getRawIntervalDetail(detail, account);

  if (!account && detail.type === "userbased") {
    return getRawIntervalDetail(defaultIntervalDetail, undefined);
  }
  return accountInterval;
}
