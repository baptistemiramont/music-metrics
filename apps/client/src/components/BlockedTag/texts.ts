import { translated } from "../../services/language";

const en = {
  label: "Blocked",
  title: "You told Spotify not to play this artist",
};

const fr: typeof en = {
  label: "Bloqué",
  title: "Tu as demandé à Spotify de ne pas lire cet artiste",
};

export const texts = translated(en, fr);
