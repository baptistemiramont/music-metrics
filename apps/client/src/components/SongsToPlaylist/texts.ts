import { translated } from "../../services/language";

const en = {
  create: "Create playlist",
  onlyLocal: "Spotify cannot add local files to a playlist",
  notLoaded: "Could not load the songs of the playlist",
};

const fr: typeof en = {
  create: "Créer une playlist",
  onlyLocal: "Spotify ne peut pas ajouter de fichiers locaux à une playlist",
  notLoaded: "Les titres de la playlist n'ont pas pu être chargés",
};

export const texts = translated(en, fr);
