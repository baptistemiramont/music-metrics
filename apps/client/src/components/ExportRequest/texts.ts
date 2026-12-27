import { translated } from "../../services/language";

const en = { ask: "Ask Spotify for my data" };

const fr: typeof en = { ask: "Demander mes données à Spotify" };

export const texts = translated(en, fr);
