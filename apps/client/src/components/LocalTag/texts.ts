import { translated } from "../../services/language";

const en = { label: "Local", title: "A file you added to Spotify yourself" };

const fr: typeof en = {
  label: "Local",
  title: "Un fichier que tu as ajouté toi-même à Spotify",
};

export const texts = translated(en, fr);
