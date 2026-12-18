import { translated } from "../../services/language";

const en = {
  welcome: (name: string) => `Welcome, ${name}`,
  tinyTitle: "Welcome",
  subtitle: "Here is what happened for the period you chose on the right",
};

const fr: typeof en = {
  welcome: (name) => `Bienvenue, ${name}`,
  tinyTitle: "Bienvenue",
  subtitle: "Voici ce qui s'est passé sur la période choisie à droite",
};

export const texts = translated(en, fr);
