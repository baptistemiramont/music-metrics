import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  // Listens of the history, or songs
  selected: (count: number, listens: boolean) =>
    `${plural(count, listens ? "listen" : "song")} selected`,
  addToPlaylist: "Add to playlist",
  remove: (listens: number) => `Remove ${plural(listens, "listen")} from stats`,
};

const fr: typeof en = {
  selected: (count, listens) =>
    listens
      ? plural(count, "écoute sélectionnée", "écoutes sélectionnées")
      : plural(count, "titre sélectionné", "titres sélectionnés"),
  addToPlaylist: "Ajouter à une playlist",
  remove: (listens) => `Retirer ${plural(listens, "écoute")} des stats`,
};

export const texts = translated(en, fr);
