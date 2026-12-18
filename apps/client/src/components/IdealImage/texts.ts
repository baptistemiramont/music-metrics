import { translated } from "../../services/language";

const en = { cover: "cover" };

const fr: typeof en = { cover: "pochette" };

export const texts = translated(en, fr);
