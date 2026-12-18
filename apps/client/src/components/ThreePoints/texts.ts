import { translated } from "../../services/language";

const en = { noAction: "No action available" };

const fr: typeof en = { noAction: "Aucune action disponible" };

export const texts = translated(en, fr);
