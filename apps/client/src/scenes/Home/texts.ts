import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  welcome: (name: string) => `Welcome, ${name}`,
  tinyTitle: "Welcome",
  subtitle: "Here is what happened for the period you chose on the right",
  streak: {
    inARow: (n: number) => `${plural(n, "day")} in a row.`,
    listenToday: "Listen to a song today to keep the streak.",
    nextFlame: (n: number) => `Next flame at ${plural(n, "day")}.`,
  },
};

const fr: typeof en = {
  welcome: (name) => `Bienvenue, ${name}`,
  tinyTitle: "Bienvenue",
  subtitle: "Voici ce qui s'est passé sur la période choisie à droite",
  streak: {
    inARow: (n) => `${plural(n, "jour")} d'affilée.`,
    listenToday: "Écoute un titre aujourd'hui pour garder la série.",
    nextFlame: (n) => `Prochaine flamme à ${plural(n, "jour")}.`,
  },
};

export const texts = translated(en, fr);
