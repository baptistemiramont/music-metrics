import { translated } from "../../services/language";

const en = {
  play: "Play",
  addToPlaylist: "Add to playlist",
  remove: "Remove from stats",
};

const fr: typeof en = {
  play: "Lire",
  addToPlaylist: "Ajouter à une playlist",
  remove: "Retirer des stats",
};

export const texts = translated(en, fr);
