// Which song the versions just played count for, without the database: the
// callers read the stored versions and the ISRCs first.

// How many merges a chain of versions follows at most, against a loop
export const MAX_MERGE_CHAIN = 10;

export interface PlayedVersion {
  // Local files have none, and nothing on Spotify to match
  id: string | null;
  isrc?: string;
}

export interface StoredVersion {
  id: string;
  isrc?: string;
  mergedInto?: string;
}

// Follows mergedInto to the current primary version: a primary version can be
// merged into another one later, and its versions keep pointing at it. Steps
// are only taken to stored versions, so a broken chain ends on one.
export function primaryIdOf(
  version: Pick<StoredVersion, "id" | "mergedInto">,
  storedById: Map<string, Pick<StoredVersion, "mergedInto">>,
) {
  const seen = new Set([version.id]);
  let id =
    version.mergedInto && storedById.has(version.mergedInto)
      ? version.mergedInto
      : version.id;
  while (!seen.has(id)) {
    seen.add(id);
    const next = storedById.get(id)?.mergedInto;
    if (!next || !storedById.has(next)) {
      break;
    }
    id = next;
  }
  return id;
}

// stored: the stored versions with the played ids or ISRCs, and the versions
// they are merged into down to the end of each chain.
//
// - primaryIdById: the version each played one counts under
// - newIds: the played versions to store as songs of their own
// - mergedVersions: the played versions to store as versions of another one,
//   by the id of the primary version they are merged into
export function resolveVersions(
  played: PlayedVersion[],
  stored: StoredVersion[],
) {
  const storedById = new Map(stored.map((version) => [version.id, version]));
  const storedByIsrc = new Map(
    stored
      .filter((version) => version.isrc && !version.mergedInto)
      .map((version) => [version.isrc!, version]),
  );
  // ISRCs met earlier in the batch, with the version their song counts under
  const primaryIdByIsrc = new Map<string, string>();
  const primaryIdById = new Map<string, string>();
  const newIds: string[] = [];
  const mergedVersions = new Map<string, string>();

  const countUnder = (id: string, primaryId: string) => {
    primaryIdById.set(id, primaryId);
    if (id !== primaryId && !storedById.has(id)) {
      mergedVersions.set(id, primaryId);
    }
  };

  for (const { id, isrc } of played) {
    if (!id || primaryIdById.has(id)) {
      continue;
    }

    const storedPrimary = isrc ? storedByIsrc.get(isrc) : undefined;
    if (storedPrimary) {
      countUnder(id, primaryIdOf(storedPrimary, storedById));
      continue;
    }

    const storedVersion = storedById.get(id);
    if (storedVersion) {
      const primaryId = primaryIdOf(storedVersion, storedById);
      countUnder(id, primaryId);
      if (isrc && !primaryIdByIsrc.has(isrc)) {
        primaryIdByIsrc.set(isrc, primaryId);
      }
      continue;
    }

    const primaryIdInBatch = isrc ? primaryIdByIsrc.get(isrc) : undefined;
    if (primaryIdInBatch) {
      countUnder(id, primaryIdInBatch);
      continue;
    }

    countUnder(id, id);
    newIds.push(id);
    if (isrc) {
      primaryIdByIsrc.set(isrc, id);
    }
  }

  return { primaryIdById, newIds, mergedVersions };
}
