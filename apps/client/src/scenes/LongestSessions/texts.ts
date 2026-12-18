import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  longestSessions: {
    subtitle:
      "You can find here the 5 longest listening sessions you have been through",
    loading: "Loading your longest sessions, this can take a bit of time",
    none: "No longest session",
    title: "5 longest sessions",
  },
  // When a session started, how long it lasted and its number of songs
  session: (start: string, duration: string, songs: number) =>
    `${start} for ${duration} (${plural(songs, "song")})`,
};

const fr: typeof en = {
  longestSessions: {
    subtitle: "Voici tes 5 plus longues sessions d'écoute",
    loading:
      "Chargement de tes plus longues sessions, cela peut prendre un moment",
    none: "Aucune session d'écoute",
    title: "Les 5 plus longues sessions",
  },
  session: (start: string, duration: string, songs: number) =>
    `${start}, pendant ${duration} (${plural(songs, "titre")})`,
};

export const texts = translated(en, fr);
