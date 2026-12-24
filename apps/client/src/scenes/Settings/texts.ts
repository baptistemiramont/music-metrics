import { createElement, Fragment, ReactNode } from "react";
import { RequestSource } from "../../services/apis/admin";
import { IsrcLookupState } from "../../services/apis/versions";
import { translated } from "../../services/language";
import { formatNumber, formatPercent, plural } from "../../services/numbers";
import { ImporterStateType } from "../../services/redux/modules/import/types";

const en = {
  language: {
    title: "Language",
    line: "Language of the interface",
    follow: "Same as the browser",
  },
  settings: {
    loading: "Your settings are loading",
    subtitle:
      "Here are the settings for Music Metrics, anyone with an account can access this page",
    tabs: { account: "Account", statistics: "Statistics", admin: "Admin" },
  },
  // The answer of the buttons that turn a setting of the instance on or off
  yesNo: (yes: boolean): string => (yes ? "YES" : "NO"),
  accountInfos: {
    title: "Account infos",
    id: "Account ID",
    name: "Account name",
    registrations: "Allow new registrations",
    allowed: (allowed: boolean) => allowed.toString(),
    rename: "Rename account...",
    change: "Change",
  },
  allowRegistration: {
    title: "Allow registrations",
    line: "Allow new registrations",
  },
  affinity: { title: "Affinity", line: "Enable affinity feature" },
  blacklist: {
    title: "Blacklisted artists",
    explain:
      "Blacklist artists so they never appear in the statistics. Blacklisting an artist will remove already existing records and never record them again.",
    none: "You have not blacklisted any artist",
    image: "artist",
  },
  darkMode: {
    title: "Dark mode",
    line: "Dark mode type",
    follow: "Follow system theme",
    dark: "Use dark theme",
    light: "Use light theme",
  },
  dateFormat: {
    title: "Date format",
    explain: "Format of dates throughout the application for this user.",
    line: "Date format",
    sameAsLanguage: "Same as the language",
  },
  deleteUser: {
    title: "Delete users",
    confirm: "Are you sure you want to delete this user?",
    explain:
      "This will delete every data of this user, including its history. There is no way to retrieve its data afterward.",
    deletePermanently: "Delete permanently",
    delete: "Delete",
  },
  setAdmin: {
    title: "Set admin status",
    set: "Set admin",
    unset: "Unset admin",
    lastAdmin: "Cannot have less than one administrator of the platform",
  },
  spotifyAccount: {
    title: "Linked Spotify account",
    id: "Id",
    mail: "Mail",
    product: "Product type",
  },
  notifications: {
    title: "Notifications",
    device: "On this device",
    install:
      "Add Music Metrics to your home screen, then open it from there to turn the notifications on.",
    blocked:
      "The notifications are blocked: allow them for Music Metrics in the settings of the device or of the browser.",
    unavailable: "This browser cannot receive notifications.",
    notTurned: (on: boolean) =>
      `Could not turn the notifications ${on ? "on" : "off"}`,
    everyDevice: "What to be notified of, on every device where they are on:",
    kinds: {
      week: "The week just finished, at 10 am",
      recap: "The recap, on 1 December",
      service: "The end of the imports, and listens no longer recorded",
    },
  },
  relog: { title: "Miscellaneous", line: "Relog to Spotify", relog: "Relog" },
  publicToken: {
    title: "Public token",
    explain:
      "The generated url will allow anyone with it to view your stats indefinitely. The user won't be able to execute any action that modifies your account. Regenerating it will cause the older link to be deprecated instantly.",
    yours: "Your public token",
    none: "No token generated",
    regenerate: "Regenerate",
    generate: "Generate",
    delete: "Delete Token",
    copied: "Public url copied to clipboard",
  },
  importer: {
    title: "Import data",
    importing: (current: number, total: number, percent: number) =>
      `Importing ${current} of ${total}, ${formatPercent(percent)}`,
    type: "Import type",
    types: {
      [ImporterStateType.privacy]: "Account data",
      [ImporterStateType.fullPrivacy]: "Extended streaming history",
    },
    fine: "Everything looks fine for the import to work",
    import: "Import",
    here: "here",
  },
  // The import of the account data, the files of each kind given
  privacy: {
    explain: (
      here: ReactNode,
      history: ReactNode,
      playlist: ReactNode,
      library: ReactNode,
    ) =>
      createElement(
        Fragment,
        null,
        "Here you can import previous data from Spotify privacy data. You can request them ",
        here,
        ". It usually takes a week for them to get back to you. Once received, upload here your files beginning with ",
        history,
        ", the ones beginning with ",
        playlist,
        " for the local files you added to Spotify to be recognized, and ",
        library,
        " for the artists you told Spotify not to play to be tagged.",
      ),
    select:
      "Select your StreamingHistoryX.json, PlaylistX.json and YourLibrary.json files",
    wrong: (history: ReactNode, playlist: ReactNode, library: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Some files do not begin with ",
        history,
        ", ",
        playlist,
        " or ",
        library,
        ", import might not work",
      ),
  },
  // The import of the extended streaming history, the file given
  fullPrivacy: {
    explain: (file: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Here you can import previous data from Spotify privacy data. This is the data you requested by mail specifically asking for extended data. It usually takes a few weeks for them to get back to you. Once received, upload here your files beginning with ",
        file,
        ".",
      ),
    readMore: (here: ReactNode) =>
      createElement(Fragment, null, "Read more ", here),
    select: "Select your Streaming_History_Audio.json files",
    wrong: (file: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Some file do not being with ",
        file,
        ", import might not work",
      ),
  },
  importHistory: {
    title: "Import history",
    importOf: (date: string) => `Import of ${date}`,
    from: (type: ImporterStateType) => `from ${type}`,
    pause: "Pause",
    resume: "Resume",
    retry: "Retry",
    cleanUp: "Clean up",
  },
  removedListens: {
    title: "Removed listens",
    restoreAll: "Restore all",
    explain:
      "The listens you remove from the history count in no statistic. They stay known, so that an import does not add them again.",
    none: "You have not removed any listen",
    image: "album",
    restore: "Restore",
    confirm: (count: number) => `Restore ${plural(count, "listen")}?`,
    countAgain: "They will count again in every statistic.",
    failed: "Could not restore the listens",
  },
  timezone: {
    title: "Timezone",
    explain:
      "Statistics computed by the server need to know your timezone. Change this if your history does not match computed stats.",
    line: "Timezone",
    follow: "Default timezone",
  },
  statMeasurement: {
    title: "Stat measurement used",
    explain: "Measurement used to compute most listened elements.",
    line: "Stat measurement",
    count: "Count",
    duration: "Duration",
  },
  firstDayOfWeek: {
    title: "Weeks",
    explain: "The day the weeks start on, in the periods as in the statistics.",
    line: "First day of the week",
    monday: "Monday",
    sunday: "Sunday",
  },
  spotifyRequests: {
    title: "Spotify requests",
    explain:
      "The requests the instance sent Spotify, every account counted. A request counts each time it is sent, also when Spotify refused it.",
    hour: "Last hour",
    day: "24 hours",
    week: "7 days",
    sources: {
      listens: "Recording the listens",
      imports: "Imports",
      isrc: "ISRC lookups",
      tracklists: "Album tracklists",
      logins: "Logins and tokens",
      other: "Everything else",
    } satisfies Record<RequestSource, string>,
    total: "Total",
    budget: "Request budget",
    budgetExplain: `The requests the instance may send Spotify over the last 24 hours. The imports and the ISRC lookups spread over the day ${formatPercent(90)} of what the other requests leave of it, and wait once it is used up. The recording of the listens and the pages are never held back.`,
    used: (used: number, budget: number) =>
      `${formatNumber(used)} of ${formatNumber(budget)} used over the last 24 hours`,
    freedAt: (time: string) => `Used up, the imports resume on ${time}`,
    budgetLabel: "Requests over 24 hours",
    tooLow: (min: number) => `${formatNumber(min)} requests at least`,
    saved: (budget: number) => `Request budget set to ${formatNumber(budget)}`,
    notSaved: "Could not save the request budget",
    loadFailed: "Could not retrieve the requests sent Spotify",
  },
  spotifyLimits: {
    title: "Limits reached",
    explain:
      "The rate limits and the quotas Spotify answered over the last 7 days, the latest first.",
    none: "No limit reached over the last 7 days",
    rateLimited: (count: number, wait: string) =>
      count > 1
        ? `Rate limit, ${formatNumber(count)} times, ${wait} to wait`
        : `Rate limit, ${wait} to wait`,
    quota: (until: string) => `Quota, requests refused until ${until}`,
    // When a request last met it, and the work it was sent for
    lastMet: (time: string, source: string) => `${time}, ${source}`,
    seconds: (seconds: number) => `${formatNumber(seconds)} s`,
  },
  mergeVersions: {
    title: "Merge song versions",
    lookupStates: {
      "not-started": "Not started",
      running: "Running",
      paused: "Paused",
      "user-missing": "Stopped, the admin who started it is gone",
    } satisfies Record<IsrcLookupState, string>,
    explain:
      "A song released as a single, on an album and on compilations keeps the same ISRC code. Once Spotify gave these codes, the versions sharing one can be merged into a single song, for every account. The lookups ask Spotify with the account of the admin who starts them.",
    lookups: "ISRC lookups",
    pause: "Pause",
    resume: "Resume",
    start: "Start",
    lookupsDone: (found: number, none: number, remaining: number) =>
      `${plural(found, "version")} with an ISRC, ${formatNumber(none)} without, ${formatNumber(remaining)} left to look up`,
    quotaWait: (until: string) =>
      `Waiting for the Spotify quota until ${until}`,
    budgetWait: (until: string) =>
      `The request budget is used up until ${until}`,
    section: "Merge",
    merge: "Merge",
    lastMerge: (date: string, versions: number, listens: number) =>
      `Last merge on ${date}: ${plural(versions, "version")} merged, ${plural(listens, "listen")} moved`,
    running: "A merge is running",
    preview: "Preview the merge",
    versionsToMerge: "Versions to merge",
    listensMoved: "Listens moved",
    isrcsToStore: "ISRCs to store",
    noVersions: "No versions to merge",
    unknownAlbum: "Unknown album",
    confirmTitle: "Merge these versions?",
    confirm: (versions: number, listens: number, isrcs: number) =>
      `${plural(versions, "version")} will be merged into the primary version of their song, moving ${plural(listens, "listen")}, and ${plural(isrcs, "ISRC")} will be stored. Only the groups of the preview are merged, and a merge cannot be undone from the app.`,
    mergePermanently: "Merge permanently",
    merged: (versions: number, listens: number) =>
      `Merged ${plural(versions, "version")}, ${plural(listens, "listen")} moved`,
    statusFailed: "Could not retrieve the state of the version merge",
    pauseFailed: "Could not pause the ISRC lookups",
    startFailed: "Could not start the ISRC lookups",
    previewFailed: "Could not prepare the preview of the merge",
    alreadyRunning: "A merge is already running, wait for it to end",
    mergeFailed: "Could not merge the versions",
  },
};

// "de son titre" for one version, "de leur titre" for more
const ofTheirSong = (versions: number) =>
  versions < 2 ? "de son titre" : "de leur titre";

const fr: typeof en = {
  language: {
    title: "Langue",
    line: "Langue de l'interface",
    follow: "Comme le navigateur",
  },
  settings: {
    loading: "Chargement de tes réglages",
    subtitle:
      "Les réglages de Music Metrics, accessibles à toute personne qui a un compte",
    tabs: { account: "Compte", statistics: "Statistiques", admin: "Admin" },
  },
  yesNo: (yes: boolean) => (yes ? "OUI" : "NON"),
  accountInfos: {
    title: "Infos du compte",
    id: "ID du compte",
    name: "Nom du compte",
    registrations: "Nouvelles inscriptions autorisées",
    allowed: (allowed: boolean) => (allowed ? "oui" : "non"),
    rename: "Renommer le compte...",
    change: "Modifier",
  },
  allowRegistration: {
    title: "Inscriptions",
    line: "Autoriser les nouvelles inscriptions",
  },
  affinity: { title: "Affinités", line: "Activer la page Affinités" },
  blacklist: {
    title: "Artistes exclus des stats",
    explain:
      "Exclus un artiste des stats pour qu'il n'y apparaisse jamais. Ses écoutes déjà enregistrées sont retirées, et les suivantes ne seront plus enregistrées.",
    none: "Tu n'as exclu aucun artiste",
    image: "artiste",
  },
  darkMode: {
    title: "Thème sombre",
    line: "Thème",
    follow: "Comme le système",
    dark: "Thème sombre",
    light: "Thème clair",
  },
  dateFormat: {
    title: "Format des dates",
    explain: "Le format des dates dans toute l'application, pour ce compte.",
    line: "Format des dates",
    sameAsLanguage: "Comme la langue",
  },
  deleteUser: {
    title: "Supprimer des utilisateurs",
    confirm: "Veux-tu vraiment supprimer cet utilisateur ?",
    explain:
      "Toutes ses données seront supprimées, historique compris. Il sera ensuite impossible de les récupérer.",
    deletePermanently: "Supprimer définitivement",
    delete: "Supprimer",
  },
  setAdmin: {
    title: "Statut d'admin",
    set: "Rendre admin",
    unset: "Retirer les droits d'admin",
    lastAdmin: "La plateforme doit garder au moins un administrateur",
  },
  spotifyAccount: {
    title: "Compte Spotify lié",
    id: "Identifiant",
    mail: "E-mail",
    product: "Type d'offre",
  },
  notifications: {
    title: "Notifications",
    device: "Sur cet appareil",
    install:
      "Ajoute Music Metrics à ton écran d'accueil, puis ouvre-la de là pour activer les notifications.",
    blocked:
      "Les notifications sont bloquées : autorise-les pour Music Metrics dans les réglages de l'appareil ou du navigateur.",
    unavailable: "Ce navigateur ne peut pas recevoir de notifications.",
    notTurned: (on) =>
      `Les notifications n'ont pas pu être ${on ? "activées" : "désactivées"}`,
    everyDevice:
      "Ce qui est notifié, sur tous les appareils où elles sont actives :",
    kinds: {
      week: "La semaine finie, à 10 h",
      recap: "Le bilan, le 1er décembre",
      service: "La fin des imports et les écoutes qui ne s'enregistrent plus",
    },
  },
  relog: {
    title: "Divers",
    line: "Se reconnecter à Spotify",
    relog: "Se reconnecter",
  },
  publicToken: {
    title: "Jeton public",
    explain:
      "Le lien généré permet à quiconque l'a de voir tes stats, sans limite de durée. Il ne permet aucune action qui modifie ton compte. En générer un nouveau rend l'ancien lien caduc aussitôt.",
    yours: "Ton jeton public",
    none: "Aucun jeton généré",
    regenerate: "Régénérer",
    generate: "Générer",
    delete: "Supprimer le jeton",
    copied: "Lien public copié dans le presse-papiers",
  },
  importer: {
    title: "Importer des données",
    importing: (current: number, total: number, percent: number) =>
      `Import en cours : ${formatNumber(current)} sur ${formatNumber(total)}, ${formatPercent(percent)}`,
    type: "Type d'import",
    types: {
      [ImporterStateType.privacy]: "Données du compte",
      [ImporterStateType.fullPrivacy]: "Historique d'écoute étendu",
    },
    fine: "Tout semble prêt pour l'import",
    import: "Importer",
    here: "ici",
  },
  privacy: {
    explain: (
      here: ReactNode,
      history: ReactNode,
      playlist: ReactNode,
      library: ReactNode,
    ) =>
      createElement(
        Fragment,
        null,
        "Ici, tu peux importer ton historique depuis les données de confidentialité de Spotify. Tu peux les demander ",
        here,
        ". Spotify met en général une semaine à répondre. Une fois les données reçues, envoie ici tes fichiers qui commencent par ",
        history,
        ", ceux qui commencent par ",
        playlist,
        " pour que les fichiers locaux ajoutés à Spotify soient reconnus, et ",
        library,
        " pour repérer les artistes que tu as bloqués dans Spotify.",
      ),
    select:
      "Choisir tes fichiers StreamingHistoryX.json, PlaylistX.json et YourLibrary.json",
    wrong: (history: ReactNode, playlist: ReactNode, library: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Certains fichiers ne commencent ni par ",
        history,
        ", ni par ",
        playlist,
        ", ni par ",
        library,
        ", l'import risque de ne pas marcher",
      ),
  },
  fullPrivacy: {
    explain: (file: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Ici, tu peux importer ton historique depuis les données de confidentialité de Spotify. Ce sont les données que tu as demandées en précisant vouloir l'historique étendu. Spotify met en général quelques semaines à répondre. Une fois les données reçues, envoie ici tes fichiers qui commencent par ",
        file,
        ".",
      ),
    readMore: (here: ReactNode) =>
      createElement(Fragment, null, "En savoir plus ", here),
    select: "Choisir tes fichiers Streaming_History_Audio.json",
    wrong: (file: ReactNode) =>
      createElement(
        Fragment,
        null,
        "Certains fichiers ne commencent pas par ",
        file,
        ", l'import risque de ne pas marcher",
      ),
  },
  importHistory: {
    title: "Historique des imports",
    importOf: (date: string) => `Import : ${date}`,
    from: (type: ImporterStateType) =>
      type === ImporterStateType.fullPrivacy
        ? "depuis l'historique d'écoute étendu"
        : "depuis les données du compte",
    pause: "Mettre en pause",
    resume: "Reprendre",
    retry: "Réessayer",
    cleanUp: "Nettoyer",
  },
  removedListens: {
    title: "Écoutes retirées",
    restoreAll: "Tout restaurer",
    explain:
      "Les écoutes que tu retires de l'historique ne comptent dans aucune stat. Elles restent connues, pour qu'un import ne les ajoute pas de nouveau.",
    none: "Tu n'as retiré aucune écoute",
    image: "pochette",
    restore: "Restaurer",
    confirm: (count: number) => `Restaurer ${plural(count, "écoute")} ?`,
    countAgain: "Elles compteront de nouveau dans toutes les stats.",
    failed: "Impossible de restaurer les écoutes",
  },
  timezone: {
    title: "Fuseau horaire",
    explain:
      "Les stats calculées par le serveur ont besoin de ton fuseau horaire. Change-le si ton historique ne correspond pas aux stats calculées.",
    line: "Fuseau horaire",
    follow: "Fuseau par défaut",
  },
  statMeasurement: {
    title: "Mesure des stats",
    explain: "Ce qui classe les éléments les plus écoutés.",
    line: "Mesure",
    count: "Nombre d'écoutes",
    duration: "Temps d'écoute",
  },
  firstDayOfWeek: {
    title: "Semaines",
    explain:
      "Le jour où commencent les semaines, dans les périodes comme dans les stats.",
    line: "Premier jour de la semaine",
    monday: "Lundi",
    sunday: "Dimanche",
  },
  spotifyRequests: {
    title: "Requêtes Spotify",
    explain:
      "Les requêtes que l'instance a envoyées à Spotify, tous comptes confondus. Une requête compte à chaque envoi, même quand Spotify l'a refusée.",
    hour: "Dernière heure",
    day: "24 heures",
    week: "7 jours",
    sources: {
      listens: "Relevé des écoutes",
      imports: "Imports",
      isrc: "Recherches d'ISRC",
      tracklists: "Tracklists des albums",
      logins: "Connexions et jetons",
      other: "Le reste",
    },
    total: "Total",
    budget: "Budget de requêtes",
    budgetExplain: `Les requêtes que l'instance peut envoyer à Spotify sur les dernières 24 heures. Les imports et les recherches d'ISRC étalent sur la journée ${formatPercent(90)} de ce que les autres requêtes en laissent, et attendent une fois le budget épuisé. Le relevé des écoutes et les pages ne sont jamais retenus.`,
    used: (used: number, budget: number) =>
      `${formatNumber(used)} sur ${formatNumber(budget)} utilisées sur les dernières 24 heures`,
    freedAt: (time: string) => `Épuisé, les imports reprennent le ${time}`,
    budgetLabel: "Requêtes sur 24 heures",
    tooLow: (min: number) => `Au moins ${formatNumber(min)} requêtes`,
    saved: (budget: number) =>
      `Budget de requêtes réglé sur ${formatNumber(budget)}`,
    notSaved: "Le budget de requêtes n'a pas pu être enregistré",
    loadFailed: "Les requêtes envoyées à Spotify n'ont pas pu être récupérées",
  },
  spotifyLimits: {
    title: "Limites atteintes",
    explain:
      "Les limites de débit et les quotas que Spotify a opposés sur les 7 derniers jours, les plus récents d'abord.",
    none: "Aucune limite atteinte sur les 7 derniers jours",
    rateLimited: (count: number, wait: string) =>
      count > 1
        ? `Limite de débit, ${formatNumber(count)} fois, ${wait} d'attente`
        : `Limite de débit, ${wait} d'attente`,
    quota: (until: string) => `Quota, requêtes refusées jusqu'au ${until}`,
    lastMet: (time: string, source: string) => `${time}, ${source}`,
    seconds: (seconds: number) => `${formatNumber(seconds)} s`,
  },
  mergeVersions: {
    title: "Fusionner les versions des titres",
    lookupStates: {
      "not-started": "Pas lancée",
      running: "En cours",
      paused: "En pause",
      "user-missing": "Arrêtée, l'admin qui l'a lancée n'existe plus",
    },
    explain:
      "Un titre sorti en single, sur un album et sur des compilations garde le même code ISRC. Une fois ces codes obtenus de Spotify, les versions qui en partagent un peuvent être fusionnées en un seul titre, pour tous les comptes. La recherche interroge Spotify avec le compte de l'admin qui la lance.",
    lookups: "Recherche des ISRC",
    pause: "Mettre en pause",
    resume: "Reprendre",
    start: "Lancer",
    lookupsDone: (found: number, none: number, remaining: number) =>
      `${plural(found, "version")} avec un ISRC, ${formatNumber(none)} sans, ${formatNumber(remaining)} encore à chercher`,
    quotaWait: (until: string) =>
      `En attente du quota de Spotify jusqu'au ${until}`,
    budgetWait: (until: string) =>
      `Budget de requêtes épuisé jusqu'au ${until}`,
    section: "Fusion",
    merge: "Fusionner",
    lastMerge: (date: string, versions: number, listens: number) =>
      `Dernière fusion : ${date}, ${plural(versions, "version fusionnée", "versions fusionnées")}, ${plural(listens, "écoute déplacée", "écoutes déplacées")}`,
    running: "Une fusion est en cours",
    preview: "Voir l'aperçu de la fusion",
    versionsToMerge: "Versions à fusionner",
    listensMoved: "Écoutes déplacées",
    isrcsToStore: "ISRC à enregistrer",
    noVersions: "Aucune version à fusionner",
    unknownAlbum: "Album inconnu",
    confirmTitle: "Fusionner ces versions ?",
    confirm: (versions: number, listens: number, isrcs: number) =>
      `${plural(versions, "version sera fusionnée", "versions seront fusionnées")} dans la version principale ${ofTheirSong(versions)}, ce qui déplacera ${plural(listens, "écoute")}, et ${plural(isrcs, "code ISRC sera enregistré", "codes ISRC seront enregistrés")}. Seuls les groupes de l'aperçu sont fusionnés, et une fusion ne peut pas être annulée depuis l'app.`,
    mergePermanently: "Fusionner définitivement",
    merged: (versions: number, listens: number) =>
      `${plural(versions, "version fusionnée", "versions fusionnées")}, ${plural(listens, "écoute déplacée", "écoutes déplacées")}`,
    statusFailed: "Impossible de récupérer l'état de la fusion des versions",
    pauseFailed: "Impossible de mettre en pause la recherche des ISRC",
    startFailed: "Impossible de lancer la recherche des ISRC",
    previewFailed: "Impossible de préparer l'aperçu de la fusion",
    alreadyRunning: "Une fusion est déjà en cours, attends qu'elle se termine",
    mergeFailed: "Impossible de fusionner les versions",
  },
};

export const texts = translated(en, fr);
