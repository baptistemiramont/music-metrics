import { translated } from "../../services/language";

const en = {
  dialog: {
    title: "Add to a playlist",
    explanation:
      "Either select a playlist to add the songs to, or create a new one.",
    createTab: "Create",
    existingTab: "Add to existing",
    name: "Name of the playlist...",
    select: "Select a playlist",
    cover: "playlist cover",
    add: "Add",
    create: "Create",
  },
  countChooser: {
    label: "Number of items",
    custom: "Custom",
    customAmount: "Custom amount",
  },
};

const fr: typeof en = {
  dialog: {
    title: "Ajouter à une playlist",
    explanation:
      "Choisis une playlist où ajouter les titres, ou crées-en une nouvelle.",
    createTab: "Créer",
    existingTab: "Ajouter à une existante",
    name: "Nom de la playlist...",
    select: "Choisis une playlist",
    cover: "image de la playlist",
    add: "Ajouter",
    create: "Créer",
  },
  countChooser: {
    label: "Nombre de titres",
    custom: "Personnalisé",
    customAmount: "Nombre personnalisé",
  },
};

export const texts = translated(en, fr);
