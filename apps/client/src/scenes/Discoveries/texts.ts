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
  releases: {
    title: "Out in this period",
    info: "Albums and singles that came out in this period and that you listened to, compilations left out. The days to your first listen show when the release is dated to the day and came out after your first listen ever",
    empty: "No release heard in this period",
    // released: "1 Mar" to the day, else "March 2026" or "2026"
    detail: (
      released: { date: string; toTheDay: boolean },
      delay: number | null,
    ) =>
      `, out ${released.toTheDay ? "on" : "in"} ${released.date}${delay === null ? "" : `, heard ${delay === 0 ? "the same day" : `${plural(delay, "day")} later`}`}`,
  },
  late: {
    title: "Old to the world, new to you",
    info: "Songs you heard for the first time, out 5 years or more before the year of your first listen. A song is as old as the earliest album it is on",
    empty: "No old song discovered in this period",
    detail: (releaseYear: number, years: number) =>
      `, out in ${releaseYear}, discovered ${plural(years, "year")} later`,
  },
  exploration: {
    title: "Exploration over time",
    info: "The share of your listening at each point of the chart, from an hour to a year depending on the period, that went to songs you heard for the first time then",
    // "12 listens of new songs", or a time
    detail: (newListened: string) => `${newListened} of new songs`,
  },
  lasting: {
    title: "What became of your discoveries",
    info: "Artists you heard for the first time in this period and played 3 times or more, your discoveries. A discovery lasted when you played it 3 times or more from 3 months after your first listen, and faded otherwise. It is too soon to tell until 4 months after it. The lasting ones are ranked by your listening from 3 months after",
    empty:
      "No artist heard for the first time in this period was played 3 times or more",
    noneLasted: (tooSoon: boolean): string =>
      tooSoon ? "None lasted yet" : "None of them lasted",
    lasted: (artists: number) => `${formatNumber(artists)} lasted`,
    faded: (artists: number) => `${formatNumber(artists)} faded`,
    tooSoon: (artists: number) => `${formatNumber(artists)} too soon to tell`,
    firstHeard: (date: string) => `First heard on ${date}`,
    // "12 listens after 3 months", or a time
    afterThreeMonths: (listened: string) => `${listened} after 3 months`,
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
  releases: {
    title: "Sorties de la période",
    info: "Les albums et les singles sortis sur la période et que tu as écoutés, compilations exclues. Les jours avant ta première écoute s'affichent quand la sortie est datée au jour près et parue après ta toute première écoute",
    empty: "Aucune sortie écoutée sur cette période",
    detail: (released, delay) =>
      `, sorti ${released.toTheDay ? "le" : "en"} ${released.date}${delay === null ? "" : `, écouté ${delay === 0 ? "le jour même" : `${plural(delay, "jour")} après`}`}`,
  },
  late: {
    title: "Vieux titres, nouveaux pour toi",
    info: "Les titres que tu as entendus pour la première fois, sortis 5 ans ou plus avant l'année de ta première écoute. Un titre a l'âge du plus ancien album où il figure",
    empty: "Aucun vieux titre découvert sur cette période",
    detail: (releaseYear, years) =>
      `, sorti en ${releaseYear}, découvert ${plural(years, "an")} après`,
  },
  exploration: {
    title: "Exploration au fil du temps",
    info: "La part de ton écoute à chaque point de la courbe, d'une heure à une année selon la période, qui est allée à des titres que tu entendais alors pour la première fois",
    detail: (newListened) => `${newListened} de titres neufs`,
  },
  lasting: {
    title: "Ce que deviennent tes découvertes",
    info: "Les artistes que tu as entendus pour la première fois sur la période et écoutés au moins 3 fois, tes découvertes. Une découverte est restée quand tu l'as écoutée au moins 3 fois à partir de 3 mois après ta première écoute, elle s'est estompée sinon. C'est trop tôt pour le dire jusqu'à 4 mois après. Celles restées sont classées selon ton écoute à partir de 3 mois après",
    empty:
      "Aucun artiste entendu pour la première fois sur cette période n'a été écouté 3 fois ou plus",
    noneLasted: (tooSoon) =>
      tooSoon ? "Aucune n'est restée pour l'instant" : "Aucune n'est restée",
    lasted: (artists) => plural(artists, "restée"),
    faded: (artists) => plural(artists, "estompée"),
    tooSoon: (artists) => `${formatNumber(artists)} trop tôt pour le dire`,
    firstHeard: (date) => `Première écoute le ${date}`,
    afterThreeMonths: (listened) => `${listened} après 3 mois`,
  },
};

export const texts = translated(en, fr);
