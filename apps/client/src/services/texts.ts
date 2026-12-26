import { translated } from "./language.ts";
import { formatNumber, formatPercent, plural } from "./numbers.ts";

// The texts of the services: the names of the periods, the ranges and the
// durations, the decades of the releases, the weeks of the artist shares, the
// progress of the imports. The
// modules the tests load import it with its extension, and so it imports.

const en = {
  // By the name of the period, which its link carries
  periods: {
    Today: "Today",
    "This week": "This week",
    "This month": "This month",
    "This year": "This year",
    All: "All",
  },
  // "1 Dec 2026 to 18 Dec 2026", "Jan 2026 to Mar 2026"
  dayRange: (start: string, end: string) => `${start} to ${end}`,
  monthRange: (start: string, end: string) => `${start} to ${end}`,
  // Put in place of the dash of a short range whose dates are written in the
  // language, whatever the language of the interface
  rangeSeparator: " to ",
  // A period that runs to today, from the month it starts, when its dates
  // are written in the language, whatever the language of the interface
  since: (month: string) => `since ${month}`,
  hoursAndMinutes: (hours: number, minutes: number) =>
    hours === 0
      ? `${minutes} minutes`
      : `${hours} hours and ${minutes} minutes`,
  // The parts of "1d 2h 3m 4s"
  duration: {
    days: (n: number) => `${n}d`,
    hours: (n: number) => `${n}h`,
    minutes: (n: number) => `${n}m`,
    seconds: (n: number) => `${n}s`,
  },
  // The decades of the releases, "1990s", the older ones "Before 1970"
  decade: (decade: number) => `${decade}s`,
  beforeDecade: (decade: number) => `Before ${decade}`,
  // A week of the artist shares, from its first day, "Week of 1 Mar"
  weekOf: (day: string) => `Week of ${day}`,
  imports: {
    statuses: {
      progress: "In progress",
      paused: "Paused",
      success: "Success",
      failure: "Failed",
      // Failed or paused before
      "failure-removed": "Cleaned up",
    },
    // "In progress, 21% (1234/5678)", without the share once it is over
    status: (
      status: string,
      share: number | undefined,
      current: number,
      total: number,
    ) =>
      `${status}${share === undefined ? "" : `, ${formatPercent(share)}`} (${current}/${total})`,
    lookedUp: (done: number, total: number) =>
      `Looked up on Spotify: ${done} of ${total}`,
    quotaWait: (time: string) =>
      `Waiting for the Spotify quota until ${time}, then goes on by itself`,
    budgetWait: (time: string) =>
      `The request budget is used up until ${time}, then goes on by itself`,
    detailed: (completed: number, total: number, percent: number) =>
      `${formatNumber(completed)} of ${plural(total, "listen")} with their details, ${formatPercent(percent)}`,
    detailsLeft: (versions: number, artists: number) =>
      `Still to come: ${plural(versions, "track")}, ${plural(artists, "artist")}`,
    // The latest listens come first
    detailsReached: (month: string) =>
      `From the latest listens to the oldest, now in ${month}`,
  },
};

const fr: typeof en = {
  periods: {
    Today: "Aujourd'hui",
    "This week": "Cette semaine",
    "This month": "Ce mois-ci",
    "This year": "Cette année",
    All: "Tout",
  },
  dayRange: (start, end) => `du ${start} au ${end}`,
  // "d'" before a month starting with a vowel: "d'avr. 2026 à juin 2026"
  monthRange: (start, end) =>
    `${/^[aeiou]/i.test(start) ? "d'" : "de "}${start} à ${end}`,
  rangeSeparator: " au ",
  since: (month) => `depuis ${month}`,
  hoursAndMinutes: (hours, minutes) =>
    hours === 0
      ? plural(minutes, "minute")
      : `${plural(hours, "heure")} et ${plural(minutes, "minute")}`,
  duration: {
    days: (n) => `${formatNumber(n)} j`,
    hours: (n) => `${formatNumber(n)} h`,
    minutes: (n) => `${formatNumber(n)} min`,
    seconds: (n) => `${formatNumber(n)} s`,
  },
  decade: (decade) => `Années ${decade}`,
  beforeDecade: (decade) => `Avant ${decade}`,
  weekOf: (day) => `Semaine du ${day}`,
  imports: {
    statuses: {
      progress: "En cours",
      paused: "En pause",
      success: "Terminé",
      failure: "Échec",
      "failure-removed": "Nettoyé",
    },
    status: (status, share, current, total) =>
      `${status}${share === undefined ? "" : `, ${formatPercent(share)}`} (${formatNumber(current)}/${formatNumber(total)})`,
    lookedUp: (done, total) =>
      `Titres recherchés sur Spotify : ${formatNumber(done)} sur ${formatNumber(total)}`,
    quotaWait: (time) =>
      `En attente du quota Spotify jusqu'à ${time}, puis reprend tout seul`,
    budgetWait: (time) =>
      `Budget de requêtes épuisé jusqu'à ${time}, puis reprend tout seul`,
    detailed: (completed, total, percent) =>
      `${formatNumber(completed)} sur ${plural(total, "écoute")} avec leurs détails, ${formatPercent(percent)}`,
    detailsLeft: (versions, artists) =>
      `Encore attendus : ${plural(versions, "titre")}, ${plural(artists, "artiste")}`,
    detailsReached: (month) =>
      `Des dernières écoutes aux plus anciennes, désormais en ${month}`,
  },
};

export const texts = translated(en, fr);
