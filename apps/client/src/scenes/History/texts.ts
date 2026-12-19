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
  itemHistory: {
    subtitles: {
      artist:
        "Every listen of this artist, featured or not, the latest first by default",
      album: "Every listen played from this album, the latest first by default",
      song: "Every listen of this song, whatever album it was played from, the latest first by default",
    },
    all: "All listens",
    ofMonth: (month: string) => `Listens in ${month}`,
    none: "No listen yet",
    noneInMonth: "No listen this month",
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
  itemHistory: {
    subtitles: {
      artist:
        "Toutes les écoutes de cet artiste, en tant qu'artiste invité ou non, les plus récentes d'abord par défaut",
      album:
        "Toutes les écoutes jouées depuis cet album, les plus récentes d'abord par défaut",
      song: "Toutes les écoutes de ce titre, quel que soit l'album d'où il a été joué, les plus récentes d'abord par défaut",
    },
    all: "Toutes les écoutes",
    ofMonth: (month) => `Écoutes en ${month}`,
    none: "Aucune écoute pour l'instant",
    noneInMonth: "Aucune écoute ce mois-là",
  },
  columns: {
    title: "Titre",
    albumName: "Album",
    duration: "Durée",
    listenedAt: "Date d'écoute",
  },
};

export const texts = translated(en, fr);
