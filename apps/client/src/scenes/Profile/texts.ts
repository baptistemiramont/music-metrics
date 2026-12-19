import { translated } from "../../services/language";

const en = {
  subtitle: "Your whole listening history",
  // The day of the first listen, first of the totals
  since: (day: string) => `Since ${day}`,
  bests: "Number ones of all time",
  empty: "Nothing listened to yet",
};

const fr: typeof en = {
  subtitle: "Tout ton historique d'écoute",
  since: (day) => `Depuis le ${day}`,
  bests: "N°1 de toujours",
  empty: "Rien d'écouté pour l'instant",
};

export const texts = translated(en, fr);
