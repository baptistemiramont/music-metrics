import { translated } from "../../services/language";

const en = {
  subtitle:
    "You can find here all kind of stats based on the time span on the right",
};

const fr: typeof en = {
  subtitle:
    "Retrouve ici toutes sortes de stats sur la période choisie à droite",
};

export const texts = translated(en, fr);
