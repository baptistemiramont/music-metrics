import { FirstDayOfWeek } from "@music-metrics/contract";
import { translated } from "../language";

// The messages the actions of the store show

const en = {
  languageNotSaved: "Could not save the language",
  notificationsNotSaved: "Could not save the notifications",
  user: {
    renamed: (name: string) => `Successfully renamed to ${name}`,
    notRenamed: (name: string) => `Could not rename to ${name}`,
    tokenNotGenerated: "Could not generate a new public token",
    tokenNotDeleted: "Could not delete the public token",
    darkModeNotSaved: "Could not sync the dark mode to your profile",
    noActivePlayer: "Could not play the song, no active player detected",
    premiumRequired:
      "You cannot play song from the platform without a premium account",
    notPlayed: "Could not play song",
    notBlacklisted: "Could not blacklist this artist",
    notUnblacklisted: "Could not unblacklist this artist",
  },
  playlist: {
    saved: "The songs are in the playlist",
    notSaved: "Could not add the songs to the playlist",
  },
  settings: {
    serverUnreachable: "The web application can't communicate with the server",
    registrations: (open: boolean) => `Updated registration status to ${open}`,
    registrationsNotSaved: (open: boolean) =>
      `Could not update registration status to ${open}`,
    affinity: (enabled: boolean) =>
      `${enabled ? "Enabled" : "Disabled"} affinity feature`,
    affinityNotSaved: (enabled: boolean) =>
      `Could not ${enabled ? "enabled" : "disable"} affinity`,
    // No time zone: the one of the server
    timezone: (timezone: string | null | undefined) =>
      `Updated timezone status to ${timezone ?? "follow backend timezone"}`,
    timezoneNotSaved: (timezone: string | null | undefined) =>
      `Could not update timezone to ${timezone}`,
    // "default": the one of the language
    dateFormat: (format: string) => `Updated date format to ${format}`,
    dateFormatNotSaved: (format: string) =>
      `Could not update date format to ${format}`,
    statMeasurement: (measure: "number" | "duration") =>
      `Updated stat measurement to ${measure}`,
    statMeasurementNotSaved: (measure: "number" | "duration") =>
      `Could not update stat measurement to ${measure}`,
    firstDayOfWeek: (day: FirstDayOfWeek): string =>
      day === "sunday"
        ? "Weeks now start on Sunday"
        : "Weeks now start on Monday",
    firstDayOfWeekNotSaved: (day: FirstDayOfWeek): string =>
      day === "sunday"
        ? "Weeks could not start on Sunday"
        : "Weeks could not start on Monday",
  },
  admin: {
    accountsNotLoaded: "Could not retrieve all the registered accounts",
    adminNotSet: "Could not set this user admin status",
    userImporting: "This user is importing, try again once it ends",
    userNotDeleted: "Could not delete this user",
  },
  import: {
    started: "Successfully started importing",
    alreadyRunning: "An import is already running on this account",
    initFailed:
      "The initialization failed, maybe your files are wrongly formatted",
    notStarted: "The import could not start, try again later",
    notPaused: "Could not pause your import",
    cleanedUp: "Successfully cleaned up import",
    notCleanedUp: "Could not clean up your import",
  },
};

const fr: typeof en = {
  languageNotSaved: "La langue n'a pas pu être enregistrée",
  notificationsNotSaved: "Les notifications n'ont pas pu être enregistrées",
  user: {
    renamed: (name) => `Ton nom est désormais ${name}`,
    notRenamed: (name) => `Impossible de changer ton nom en ${name}`,
    tokenNotGenerated: "Le nouveau jeton public n'a pas pu être créé",
    tokenNotDeleted: "Le jeton public n'a pas pu être supprimé",
    darkModeNotSaved:
      "Le thème sombre n'a pas pu être enregistré dans ton profil",
    noActivePlayer: "Impossible de lire le titre : aucun lecteur actif trouvé",
    premiumRequired:
      "Il faut un compte Spotify Premium pour lancer un titre depuis l'app",
    notPlayed: "Le titre n'a pas pu être lu",
    notBlacklisted: "Cet artiste n'a pas pu être exclu des stats",
    notUnblacklisted: "Cet artiste n'a pas pu être réintégré aux stats",
  },
  playlist: {
    saved: "Les titres sont dans la playlist",
    notSaved: "Les titres n'ont pas pu être ajoutés à la playlist",
  },
  settings: {
    serverUnreachable: "L'application n'arrive pas à joindre le serveur",
    registrations: (open) =>
      open ? "Inscriptions ouvertes" : "Inscriptions fermées",
    registrationsNotSaved: (open) =>
      open
        ? "Les inscriptions n'ont pas pu être ouvertes"
        : "Les inscriptions n'ont pas pu être fermées",
    affinity: (enabled) =>
      enabled ? "Affinités activées" : "Affinités désactivées",
    affinityNotSaved: (enabled) =>
      enabled
        ? "Les affinités n'ont pas pu être activées"
        : "Les affinités n'ont pas pu être désactivées",
    timezone: (timezone) =>
      `Fuseau horaire réglé sur ${timezone ?? "celui du serveur"}`,
    timezoneNotSaved: (timezone) =>
      `Le fuseau horaire n'a pas pu être réglé sur ${timezone ?? "celui du serveur"}`,
    dateFormat: (format) =>
      `Format des dates réglé sur ${format === "default" ? "celui de la langue" : format}`,
    dateFormatNotSaved: (format) =>
      `Le format des dates n'a pas pu être réglé sur ${format === "default" ? "celui de la langue" : format}`,
    statMeasurement: (measure) =>
      measure === "number"
        ? "Les stats comptent désormais les écoutes"
        : "Les stats comptent désormais le temps d'écoute",
    statMeasurementNotSaved: (measure) =>
      measure === "number"
        ? "Les stats n'ont pas pu passer au compte des écoutes"
        : "Les stats n'ont pas pu passer au temps d'écoute",
    firstDayOfWeek: (day) =>
      day === "sunday"
        ? "Les semaines commencent désormais le dimanche"
        : "Les semaines commencent désormais le lundi",
    firstDayOfWeekNotSaved: (day) =>
      day === "sunday"
        ? "Les semaines n'ont pas pu passer au dimanche"
        : "Les semaines n'ont pas pu passer au lundi",
  },
  admin: {
    accountsNotLoaded: "Les comptes inscrits n'ont pas pu être récupérés",
    adminNotSet: "Le statut d'admin de ce compte n'a pas pu être changé",
    userImporting:
      "Ce compte a un import en cours, réessaie quand il sera fini",
    userNotDeleted: "Ce compte n'a pas pu être supprimé",
  },
  import: {
    started: "Import lancé",
    alreadyRunning: "Un import est déjà en cours sur ce compte",
    initFailed:
      "L'import n'a pas pu démarrer : tes fichiers ne sont peut-être pas au bon format",
    notStarted: "L'import n'a pas pu démarrer, réessaie plus tard",
    notPaused: "Ton import n'a pas pu être mis en pause",
    cleanedUp: "Import nettoyé",
    notCleanedUp: "Ton import n'a pas pu être nettoyé",
  },
};

export const texts = translated(en, fr);
