import { translated } from "../../services/language";

const en = {
  offline: (keptAt: string) => `Offline, showing stats from ${keptAt}`,
  guest: "You are viewing as guest",
  // The tabs other than Home, a page of the menu
  tabs: { songs: "Songs", artists: "Artists", albums: "Albums", more: "More" },
};

const fr: typeof en = {
  offline: (keptAt: string) => `Hors ligne, stats mises à jour : ${keptAt}`,
  guest: "Tu consultes ces stats en tant qu'invité",
  tabs: {
    songs: "Titres",
    artists: "Artistes",
    albums: "Albums",
    more: "Plus",
  },
};

export const texts = translated(en, fr);
