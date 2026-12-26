import { createHash } from "crypto";

import { LOCAL_ID } from "./localFiles";

const AWAITED_ID_PREFIX = "awaited-";

// The ids of the albums and the artists an export only names, until Spotify
// tells which ones they are.
const AWAITED_ID = new RegExp(`^${AWAITED_ID_PREFIX}`);

// Neither a local file nor what Spotify is still to tell has a Spotify id.
export const NOT_ON_SPOTIFY = new RegExp(
  `${LOCAL_ID.source}|${AWAITED_ID.source}`,
);

export const isAwaitedId = (id: string) => AWAITED_ID.test(id);

// The same name gets the same id at each import.
export const toAwaitedId = (kind: "album" | "artist", ...names: string[]) =>
  AWAITED_ID_PREFIX +
  createHash("sha256")
    .update(JSON.stringify([kind, ...names]))
    .digest("hex")
    .slice(0, 22);
