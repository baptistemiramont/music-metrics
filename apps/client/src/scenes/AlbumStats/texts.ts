import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  albumStats: {
    rankLoading: "Album rank is loading",
    context: "Context",
    // The duration of the album and its number of tracks
    duration: (duration: string, tracks: number) =>
      `${duration} (${plural(tracks, "track")})`,
    totalDuration: "Total duration",
    mostListened: "Most listened tracks",
    cover: "album cover",
  },
  wrapper: {
    neverListened:
      "You never listened to this album, might be someone else registered",
  },
};

const fr: typeof en = {
  albumStats: {
    rankLoading: "Chargement du classement de l'album",
    context: "Contexte",
    duration: (duration: string, tracks: number) =>
      `${duration} (${plural(tracks, "titre")})`,
    totalDuration: "Durée totale",
    mostListened: "Titres les plus écoutés",
    cover: "pochette de l'album",
  },
  wrapper: {
    neverListened:
      "Tu n'as jamais écouté cet album, un autre compte l'a peut-être fait",
  },
};

export const texts = translated(en, fr);
