import { translated } from "../../services/language";

// Blacklisted: left out of the statistics
const en = {
  blacklist: {
    title: (artist: string | undefined) =>
      `Do you really want to blacklist ${artist}`,
    message:
      "Doing this will hide this artist from every computed statistics and song history.",
    confirm: (artist: string | undefined) =>
      `I understand, blacklist ${artist}`,
  },
  unblacklist: {
    title: (artist: string | undefined) =>
      `Do you really want to unblacklist ${artist}`,
    message:
      "Unblacklisting will result in having the artist back in the computed statistics and song history.",
    confirm: (artist: string | undefined) =>
      `I understand, unblacklist ${artist}`,
  },
};

const fr: typeof en = {
  blacklist: {
    title: (artist) => `Veux-tu vraiment exclure ${artist} des stats ?`,
    message:
      "Cet artiste disparaîtra de toutes les stats et de l'historique d'écoute.",
    confirm: (artist) => `J'ai compris, exclure ${artist}`,
  },
  unblacklist: {
    title: (artist) => `Veux-tu vraiment réintégrer ${artist} aux stats ?`,
    message:
      "Cet artiste reviendra dans les stats et dans l'historique d'écoute.",
    confirm: (artist) => `J'ai compris, réintégrer ${artist}`,
  },
};

export const texts = translated(en, fr);
