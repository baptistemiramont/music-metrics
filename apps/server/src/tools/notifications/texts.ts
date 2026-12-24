import { NotificationLanguage } from "../../database/schemas/notifiedDevice";

// The texts of the notifications: the server writes them, as no page of the
// client runs when a device receives one.

interface Week {
  listens: number;
  durationMs: number;
  artist: string | null;
}

interface Text {
  title: string;
  body: string;
}

interface Texts {
  week: (week: Week) => Text;
  recap: (year: number) => Text;
  refused: Text;
  imported: Text;
  importFailed: Text;
}

const hoursAndMinutes = (durationMs: number) => {
  const minutes = Math.floor(durationMs / 60_000);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
};

const en: Texts = {
  week: ({ listens, durationMs, artist }) => {
    const { hours, minutes } = hoursAndMinutes(durationMs);
    const count = `${listens.toLocaleString("en-US")} ${listens === 1 ? "listen" : "listens"}`;
    const time = hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
    return {
      title: "Your week in music",
      body: `${count}, ${time}.${artist ? ` Most listened to: ${artist}` : ""}`,
    };
  },
  recap: (year) => ({
    title: `Your ${year} recap is here`,
    body: "A year of listening, ready to read",
  }),
  refused: {
    title: "Your listens are no longer recorded",
    body: "Spotify refuses access to your account. Relog to Spotify from the settings.",
  },
  imported: {
    title: "Import done",
    body: "Your listens are in your statistics",
  },
  importFailed: {
    title: "The import failed",
    body: "Start it again from the settings",
  },
};

const fr: Texts = {
  week: ({ listens, durationMs, artist }) => {
    const { hours, minutes } = hoursAndMinutes(durationMs);
    const count = `${listens.toLocaleString("fr-FR")} ${listens < 2 ? "écoute" : "écoutes"}`;
    const time = hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
    return {
      title: "Ta semaine en musique",
      body: `${count}, ${time}.${artist ? ` Artiste le plus écouté : ${artist}` : ""}`,
    };
  },
  recap: (year) => ({
    title: `Ton bilan ${year} est là`,
    body: "Une année d'écoutes, prête à lire",
  }),
  refused: {
    title: "Tes écoutes ne sont plus enregistrées",
    body: "Spotify refuse l'accès à ton compte. Reconnecte-toi à Spotify depuis les réglages.",
  },
  imported: {
    title: "Import terminé",
    body: "Tes écoutes sont dans tes statistiques",
  },
  importFailed: {
    title: "L'import a échoué",
    body: "Relance-le depuis les réglages",
  },
};

export const notificationTexts: Record<NotificationLanguage, Texts> = {
  en,
  fr,
};
