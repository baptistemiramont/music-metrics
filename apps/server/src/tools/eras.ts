// Eras: stretches of months one artist, or one genre, clearly led. A month's
// leader is found over the months around it, so one wild month is not an era.
// Taken from the fork of Your Spotify by TheTastyHanuta.
const ERA_WINDOW = 1; // months on each side
const ERA_LEAD = 1.2; // times the plays of number two
const ERA_MIN_MONTH_PLAYS = 30;
const ERA_MAX_GAP = 1; // months without a leader bridged inside an era
const ERA_MIN_MONTHS = 3;
export const ERA_MIN_SHARE = 0.03; // of all plays
// Of all plays too, higher for a genre, which gathers the plays of many
// artists, as the fork has it
export const GENRE_ERA_MIN_SHARE = 0.05;

export interface Era {
  key: string;
  // "YYYY-MM", both included
  from: string;
  to: string;
  // The leader's plays during the era, and all plays
  plays: number;
  total: number;
}

// months: "YYYY-MM" in order, with no month missing. counts[i]: the plays of
// each artist in months[i], totals[i]: all plays in it.
export function findEras(
  months: string[],
  counts: Map<string, number>[],
  totals: number[],
  minShare: number,
): Era[] {
  const leaders = months.map((_, i) => {
    if (totals[i]! < ERA_MIN_MONTH_PLAYS) {
      return null;
    }
    const sum = new Map<string, number>();
    let total = 0;
    const from = Math.max(0, i - ERA_WINDOW);
    const to = Math.min(months.length - 1, i + ERA_WINDOW);
    for (let j = from; j <= to; j += 1) {
      total += totals[j]!;
      for (const [key, n] of counts[j]!) {
        sum.set(key, (sum.get(key) ?? 0) + n);
      }
    }
    const [first, second] = [...sum.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
    if (
      !first ||
      first[1] < minShare * total ||
      first[1] < ERA_LEAD * (second?.[1] ?? 0) ||
      // Led by the months around it but not played in it
      !counts[i]!.has(first[0])
    ) {
      return null;
    }
    return first[0];
  });

  const runs: { key: string; from: number; to: number }[] = [];
  leaders.forEach((key, i) => {
    if (!key) {
      return;
    }
    const last = runs.at(-1);
    if (last?.key === key && i - last.to - 1 <= ERA_MAX_GAP) {
      last.to = i;
    } else {
      runs.push({ key, from: i, to: i });
    }
  });
  return runs
    .filter((run) => run.to - run.from + 1 >= ERA_MIN_MONTHS)
    .map((run) => {
      let plays = 0;
      let total = 0;
      for (let i = run.from; i <= run.to; i += 1) {
        plays += counts[i]!.get(run.key) ?? 0;
        total += totals[i]!;
      }
      return {
        key: run.key,
        from: months[run.from]!,
        to: months[run.to]!,
        plays,
        total,
      };
    });
}

// Every "YYYY-MM" from first to last
export const monthRange = (first: string, last: string) => {
  const months: string[] = [];
  let [year, month] = first.split("-").map(Number) as [number, number];
  for (
    let current = first;
    current <= last;
    current = `${year}-${String(month).padStart(2, "0")}`
  ) {
    months.push(current);
    month += 1;
    if (month > 12) {
      year += 1;
      month = 1;
    }
  }
  return months;
};
