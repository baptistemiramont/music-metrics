import { QuietFor } from "../../services/apis/journey";
import { translated } from "../../services/language";
import { formatNumber, plural } from "../../services/numbers";

const en = {
  subtitle: "Your whole listening history, from your first listen to today",
  quiet: {
    "3m": "3 months",
    "6m": "6 months",
    "1y": "1 year",
  } satisfies Record<QuietFor, string>,
  forgottenEmpty: (quiet: string) =>
    `Nothing you played 10 times or more has been quiet for ${quiet}`,
  forgottenSongs: {
    title: "Forgotten songs",
    info: "Songs you played 10 times at least, and not for the time chosen. Ranked by your listening",
    detail: (lastHeardOn: string, mostIn: string) =>
      `, last heard ${lastHeardOn}, most in ${mostIn}`,
  },
  forgottenArtists: {
    title: "Forgotten artists",
    info: "Artists credited on 10 of your listens at least, and on none for the time chosen. Played again after 6 months, they make a return. Ranked by your listening",
    detail: (lastHeardOn: string, mostIn: string) =>
      `Last heard ${lastHeardOn}, most in ${mostIn}`,
  },
  songsAlwaysThere: {
    title: "Songs always there",
    info: "Songs you played in 12 different months at least, the most months first",
    empty: "No song played in 12 different months yet",
    detail: (since: string) => `, since ${since}`,
  },
  artistsAlwaysThere: {
    title: "Artists always there",
    info: "Artists credited on your listens in 12 different months at least, the most months first",
    empty: "No artist credited in 12 different months yet",
    detail: (since: string, listens: number) =>
      `Since ${since}, ${plural(listens, "listen")}`,
  },
  fastest: {
    title: "Fastest on",
    info: "Artists whose albums and singles you heard the soonest after they came out, by the median days to their first listen. 3 releases at least, dated to the day and out since your first listen, compilations left out",
    empty: "No artist with 3 releases dated to the day yet",
    detail: (releases: number, dayOne: number) =>
      `${plural(releases, "release")}${dayOne > 0 ? `, ${formatNumber(dayOne)} heard the day they came out` : ""}`,
    // "2 days", "same day"
    delay: (days: number) => (days === 0 ? "same day" : plural(days, "day")),
  },
  hooks: {
    title: "Hooks over the years",
    info: (hooks: string) =>
      `${hooks}. The 3 strongest first hooks of each year, comebacks left out`,
    empty: "No song has hooked you yet",
  },
  currentEra: {
    ongoing: "Your era",
    latest: "Your latest era",
    detail: (dates: string, share: string) =>
      `${dates}, ${share} of your listening`,
    mostly: "Mostly ",
  },
  eras: {
    title: "Eras",
    info: "Stretches of 3 months or more when one artist, or one genre, clearly led your listening. A listen counts for each artist credited on its song, and for the genre most voted for its main artist",
    noListen: "No listen yet",
    artists: "Artists",
    genres: "Genres",
  },
  artistEras: {
    title: "Artist eras",
    info: "The artists who led your listening for 3 months or more, the latest first, with their share of your listening during the era",
    // Told when no artist era was found
    empty: "No artist has led your listening for 3 months or more yet",
    mostly: (song: string) => `, mostly ${song}`,
  },
  genreEras: {
    title: "Genre eras",
    info: "The genres that led your listening for 3 months or more, the latest first, with their share of your listening during the era. A listen counts for the genre most voted for its main artist",
    empty: "No genre has led your listening for 3 months or more yet",
  },
};

const fr: typeof en = {
  subtitle: "Tout ton historique d'écoute, de ta première écoute à aujourd'hui",
  quiet: { "3m": "3 mois", "6m": "6 mois", "1y": "1 an" },
  forgottenEmpty: (quiet) =>
    `Rien de ce que tu as écouté 10 fois ou plus n'a été délaissé pendant ${quiet}`,
  forgottenSongs: {
    title: "Titres oubliés",
    info: "Les titres que tu as écoutés au moins 10 fois, puis plus du tout pendant la durée choisie. Classés selon ton écoute",
    detail: (lastHeardOn, mostIn) =>
      `, dernière écoute le ${lastHeardOn}, surtout en ${mostIn}`,
  },
  forgottenArtists: {
    title: "Artistes oubliés",
    info: "Les artistes crédités sur au moins 10 de tes écoutes, puis sur aucune pendant la durée choisie. Réécoutés après 6 mois, ils font leur retour. Classés selon ton écoute",
    detail: (lastHeardOn, mostIn) =>
      `Dernière écoute le ${lastHeardOn}, surtout en ${mostIn}`,
  },
  songsAlwaysThere: {
    title: "Titres toujours là",
    info: "Les titres que tu as écoutés pendant au moins 12 mois différents, ceux qui en comptent le plus en premier",
    empty: "Aucun titre écouté pendant 12 mois différents pour l'instant",
    detail: (since) => `, depuis ${since}`,
  },
  artistsAlwaysThere: {
    title: "Artistes toujours là",
    info: "Les artistes crédités sur tes écoutes pendant au moins 12 mois différents, ceux qui en comptent le plus en premier",
    empty: "Aucun artiste crédité pendant 12 mois différents pour l'instant",
    detail: (since, listens) => `Depuis ${since}, ${plural(listens, "écoute")}`,
  },
  fastest: {
    title: "Écoutés le plus vite",
    info: "Les artistes dont tu as écouté les albums et les singles le plus tôt après leur sortie, selon le nombre médian de jours avant ta première écoute. Au moins 3 sorties, datées au jour près et parues depuis ta première écoute, compilations exclues",
    empty: "Aucun artiste avec 3 sorties datées au jour près pour l'instant",
    detail: (releases, dayOne) =>
      `${plural(releases, "sortie")}${dayOne > 0 ? `, ${plural(dayOne, "écoutée")} le jour de ${dayOne === 1 ? "sa" : "leur"} sortie` : ""}`,
    delay: (days) => (days === 0 ? "le jour même" : plural(days, "jour")),
  },
  hooks: {
    title: "Accroches au fil des ans",
    info: (hooks) =>
      `${hooks}. Les 3 plus fortes premières accroches de chaque année, sans les accroches revenues`,
    empty: "Aucun titre ne t'a encore accroché",
  },
  currentEra: {
    ongoing: "Ton époque",
    latest: "Ta dernière époque",
    detail: (dates, share) => `${dates}, ${share} de ton écoute`,
    mostly: "Surtout ",
  },
  eras: {
    title: "Époques",
    info: "Des périodes de 3 mois ou plus où un artiste, ou un genre, a nettement dominé ton écoute. Une écoute compte pour chaque artiste crédité sur son titre, et pour le genre le plus voté pour son artiste principal",
    noListen: "Aucune écoute pour l'instant",
    artists: "Artistes",
    genres: "Genres",
  },
  artistEras: {
    title: "Époques d'artistes",
    info: "Les artistes qui ont dominé ton écoute pendant 3 mois ou plus, du plus récent au plus ancien, avec leur part de ton écoute pendant l'époque",
    empty: "Aucun artiste n'a encore dominé ton écoute pendant 3 mois ou plus",
    mostly: (song) => `, surtout ${song}`,
  },
  genreEras: {
    title: "Époques de genres",
    info: "Les genres qui ont dominé ton écoute pendant 3 mois ou plus, du plus récent au plus ancien, avec leur part de ton écoute pendant l'époque. Une écoute compte pour le genre le plus voté pour son artiste principal",
    empty: "Aucun genre n'a encore dominé ton écoute pendant 3 mois ou plus",
  },
};

export const texts = translated(en, fr);

// The text with a capital first letter, to open a line
export const capitalized = (text: string) =>
  text.replace(/^./, (first) => first.toUpperCase());
