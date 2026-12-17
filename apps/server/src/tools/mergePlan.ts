// Which versions the merge gathers, without the database.

export interface PlannedVersion {
  id: string;
  isrc: string;
  listens: number;
  createdAtMs: number;
}

export interface MergeGroup {
  isrc: string;
  primaryId: string;
  versionIds: string[];
}

// The version with the most listens stays, then the oldest, then the
// smallest id
const byPrimaryOrder = (a: PlannedVersion, b: PlannedVersion) =>
  b.listens - a.listens ||
  a.createdAtMs - b.createdAtMs ||
  a.id.localeCompare(b.id);

// Versions sharing an ISRC are the same song: every group keeps one of them as
// its primary version and merges the others into it. The most listened songs
// come first.
export function planMerge(versions: PlannedVersion[]): MergeGroup[] {
  const byIsrc = new Map<string, PlannedVersion[]>();
  for (const version of versions) {
    byIsrc.set(version.isrc, [...(byIsrc.get(version.isrc) ?? []), version]);
  }
  return [...byIsrc.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([isrc, group]) => {
      const [primary, ...others] = [...group].sort(byPrimaryOrder);
      return { isrc, primary: primary!, versionIds: others.map((v) => v.id) };
    })
    .sort((a, b) => b.primary.listens - a.primary.listens)
    .map(({ isrc, primary, versionIds }) => ({
      isrc,
      primaryId: primary.id,
      versionIds,
    }));
}

// The groups planned again at the time of the merge that the admin saw as
// they are, under the same primary version: a group that found another
// version, or whose primary version changed with new listens, waits for the
// next look.
export function approvedGroups(groups: MergeGroup[], shown: MergeGroup[]) {
  const shownByIsrc = new Map(shown.map((group) => [group.isrc, group]));
  return groups.filter((group) => {
    const seen = shownByIsrc.get(group.isrc);
    if (!seen || seen.primaryId !== group.primaryId) {
      return false;
    }
    const seenIds = new Set(seen.versionIds);
    return (
      seenIds.size === group.versionIds.length &&
      group.versionIds.every((id) => seenIds.has(id))
    );
  });
}
