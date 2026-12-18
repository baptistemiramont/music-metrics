import { translated } from "../../services/language";

const en = {
  available: "A new version of Music Metrics is available",
  reload: "Reload",
};

const fr: typeof en = {
  available: "Une nouvelle version de Music Metrics est disponible",
  reload: "Recharger",
};

export const texts = translated(en, fr);
