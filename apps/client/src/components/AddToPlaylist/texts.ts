import { translated } from "../../services/language";

const en = { create: "Create playlist" };

const fr: typeof en = { create: "Créer une playlist" };

export const texts = translated(en, fr);
