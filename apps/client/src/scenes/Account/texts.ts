import { translated } from "../../services/language";

const en = {
  login: {
    title: "Login",
    welcome:
      "To access your personal dashboard, please login with your account",
    quota: (until: string) =>
      `Spotify refuses to log you in until ${until}, as the app has used up its quota.`,
    refused:
      "Spotify only opens this app to a few accounts, and turned yours away.",
    hostYourOwn: "Host your own",
    failed: "Spotify could not log you in, try again.",
    login: "Login",
    rememberMe: "Remember me",
  },
};

const fr: typeof en = {
  login: {
    title: "Connexion",
    welcome:
      "Connecte-toi avec ton compte pour accéder à ton tableau de bord personnel",
    quota: (until: string) =>
      `Spotify refuse de te connecter avant ${until} : l'app a épuisé son quota.`,
    refused:
      "Spotify n'ouvre cette app qu'à quelques comptes et a refusé le tien.",
    hostYourOwn: "Héberge la tienne",
    failed: "Spotify n'a pas pu te connecter, réessaie.",
    login: "Se connecter",
    rememberMe: "Se souvenir de moi",
  },
};

export const texts = translated(en, fr);
