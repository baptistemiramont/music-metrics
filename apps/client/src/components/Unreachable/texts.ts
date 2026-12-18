import { translated } from "../../services/language";

const en = {
  title: "You are offline",
  explain:
    "Music Metrics cannot reach its server, and keeps none of your stats on this device yet.",
  retry: "Try again",
};

const fr: typeof en = {
  title: "Tu es hors ligne",
  explain:
    "Music Metrics n'arrive pas à joindre son serveur, et ne garde encore aucune de tes stats sur cet appareil.",
  retry: "Réessayer",
};

export const texts = translated(en, fr);
