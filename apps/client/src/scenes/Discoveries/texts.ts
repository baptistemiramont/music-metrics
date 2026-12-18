import { translated } from "../../services/language";
import { formatNumber, plural } from "../../services/numbers";

const en = {
  subtitle:
    "What you heard for the first time, or again, over the time span on the right",
  newArtists: {
    title: "New artists",
    info: "Artists credited for the first time on one of your listens, as main or featured artists",
    empty: "No new artist in this period",
    since: (date: string) => `Since ${date}`,
    legend: "Heard for the first time",
  },
  newSongs: {
    title: "New songs",
    info: "Songs you heard for the first time",
    empty: "No new song in this period",
    since: (date: string, byKnownArtist: boolean) =>
      `, since ${date}${byKnownArtist ? "" : ", a new artist"}`,
    legend: (byKnownArtists: number) =>
      `${formatNumber(byKnownArtists)} by artists you knew`,
  },
  share: {
    title: "New songs' share",
    legend: "Of your listening in this period",
  },
  returns: {
    title: "Back after a break",
    info: "Artists you had heard 10 times at least, then not for half a year, and played again. Ranked by your listening since they returned",
    empty: "No artist returned in this period",
    detail: (backOn: string, lastHeardOn: string, returns: number) =>
      `Back ${backOn}, last heard ${lastHeardOn}${returns > 1 ? `, ${plural(returns, "return")}` : ""}`,
    number: "Returns",
    legend: (artists: number) =>
      `${plural(artists, "artist")} back after half a year`,
  },
  hooked: {
    info: (hooks: string) =>
      `${hooks}. Each song shows once, by its strongest hook`,
  },
};

const fr: typeof en = {
  subtitle:
    "Ce que tu as entendu pour la première fois, ou de nouveau, sur la période choisie à droite",
  newArtists: {
    title: "Nouveaux artistes",
    info: "Les artistes crédités pour la première fois sur une de tes écoutes, en artiste principal ou invité",
    empty: "Aucun nouvel artiste sur cette période",
    since: (date) => `Depuis le ${date}`,
    legend: "Entendus pour la première fois",
  },
  newSongs: {
    title: "Nouveaux titres",
    info: "Les titres que tu as entendus pour la première fois",
    empty: "Aucun nouveau titre sur cette période",
    since: (date, byKnownArtist) =>
      `, depuis le ${date}${byKnownArtist ? "" : ", un nouvel artiste"}`,
    legend: (byKnownArtists) =>
      `dont ${formatNumber(byKnownArtists)} d'artistes que tu connaissais déjà`,
  },
  share: {
    title: "Part des nouveaux titres",
    legend: "De ton écoute sur cette période",
  },
  returns: {
    title: "De retour après une pause",
    info: "Les artistes que tu avais écoutés au moins 10 fois, puis plus du tout pendant six mois, et que tu as réécoutés. Classés selon ton écoute depuis leur retour",
    empty: "Aucun artiste revenu sur cette période",
    detail: (backOn, lastHeardOn, returns) =>
      `De retour le ${backOn}, dernière écoute le ${lastHeardOn}${returns > 1 ? `, ${plural(returns, "retour")}` : ""}`,
    number: "Retours",
    legend: (artists) =>
      `${plural(artists, "artiste")} de retour après six mois`,
  },
  hooked: {
    info: (hooks) =>
      `${hooks}. Chaque titre n'apparaît qu'une fois, par sa plus forte accroche`,
  },
};

export const texts = translated(en, fr);
