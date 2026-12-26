import { translated } from "../../services/language";

const en = {
  title: "This page could not open",
  explain:
    "Reload to try again: the network may be down, or a new version of Music Metrics out.",
  reload: "Reload",
};

const fr: typeof en = {
  title: "Cette page n'a pas pu s'ouvrir",
  explain:
    "Recharge pour réessayer : le réseau est peut-être coupé, ou une nouvelle version de Music Metrics est sortie.",
  reload: "Recharger",
};

export const texts = translated(en, fr);
