import { translated } from "../../services/language";

const en = {
  offline: (keptAt: string) => `Offline, showing stats from ${keptAt}`,
  guest: "You are viewing as guest",
  repository: "Source code on GitHub",
  // The tabs other than Home and Profile, pages of the menu
  tabs: { songs: "Songs", artists: "Artists", more: "More" },
};

const fr: typeof en = {
  offline: (keptAt: string) => `Hors ligne, stats mises à jour : ${keptAt}`,
  guest: "Tu consultes ces stats en tant qu'invité",
  repository: "Code source sur GitHub",
  tabs: { songs: "Titres", artists: "Artistes", more: "Plus" },
};

export const texts = translated(en, fr);
