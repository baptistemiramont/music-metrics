import { translated } from "../../services/language";

const en = { allListens: "All listens" };

const fr: typeof en = { allListens: "Toutes les écoutes" };

export const texts = translated(en, fr);
