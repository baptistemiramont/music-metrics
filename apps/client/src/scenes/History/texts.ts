import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  history: {
    removeFailed: "Could not remove the listens",
    restoreFailed: "Could not restore the listens",
    subtitle: "Here are the songs you listened to, the latest first by default",
    title: "Your history",
    search: "Search the history",
    followInterval: "Follow interval",
    removed: (count: number) => `${plural(count, "listen")} removed from stats`,
    undo: "Undo",
  },
  columns: {
    title: "Title",
    albumName: "Album name",
    duration: "Duration",
    listenedAt: "Listened at",
  },
};

const fr: typeof en = {
  history: {
    removeFailed: "Impossible de retirer les écoutes",
    restoreFailed: "Impossible de restaurer les écoutes",
    subtitle:
      "Voici les titres que tu as écoutés, les plus récents d'abord par défaut",
    title: "Ton historique",
    search: "Rechercher dans l'historique",
    followInterval: "Suivre la période",
    removed: (count: number) =>
      `${plural(count, "écoute retirée", "écoutes retirées")} des stats`,
    undo: "Annuler",
  },
  columns: {
    title: "Titre",
    albumName: "Album",
    duration: "Durée",
    listenedAt: "Date d'écoute",
  },
};

export const texts = translated(en, fr);
