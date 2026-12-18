import { translated } from "../../services/language";

const en = { loading: "Loading your stats" };

const fr: typeof en = { loading: "Chargement de tes stats" };

export const texts = translated(en, fr);
