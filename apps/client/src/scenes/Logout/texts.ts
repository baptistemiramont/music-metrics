import { translated } from "../../services/language";

const en = {
  loggingOut: "You are being logged out",
  offline: "You need a connection to log out",
};

const fr: typeof en = {
  loggingOut: "Déconnexion en cours",
  offline: "Tu dois être en ligne pour te déconnecter",
};

export const texts = translated(en, fr);
