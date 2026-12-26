import { translated } from "../../services/language";

const en = { failed: "Part of the page could not load" };

const fr: typeof en = { failed: "Une partie de la page n'a pas pu se charger" };

export const texts = translated(en, fr);
