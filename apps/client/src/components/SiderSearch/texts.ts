import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

type Kind = "artist" | "album" | "track";

// Each kind searched with its article
const FRENCH_KINDS: Record<Kind, string> = {
  artist: "un artiste",
  album: "un album",
  track: "un titre",
};

const en = {
  searchFor: (kinds: Kind[]) => `Search for an ${kinds.join(", ")}...`,
  results: (count: number) => `${count} results`,
  tracks: "Tracks",
  artists: "Artists",
  albums: "Albums",
};

const fr: typeof en = {
  // "un artiste, un titre ou un album"
  searchFor: (kinds: Kind[]) => {
    const named = kinds.map((kind) => FRENCH_KINDS[kind]);
    const last = named.pop();
    return `Rechercher ${named.length > 0 ? `${named.join(", ")} ou ${last}` : (last ?? "")}...`;
  },
  results: (count: number) => plural(count, "résultat"),
  tracks: "Titres",
  artists: "Artistes",
  albums: "Albums",
};

export const texts = translated(en, fr);
