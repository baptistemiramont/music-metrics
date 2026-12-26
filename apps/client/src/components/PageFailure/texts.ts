import { translated } from "../../services/language";

const en = {
  failed: "This page could not load",
  missing: "This page does not exist",
};

const fr: typeof en = {
  failed: "Cette page n'a pas pu se charger",
  missing: "Cette page n'existe pas",
};

export const texts = translated(en, fr);
