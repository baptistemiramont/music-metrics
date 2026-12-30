// The texts of the landing page, read at build (plugin.ts): it is written in
// its two languages, each at an address of its own.

import type { Language } from "@music-metrics/contract";

// Writes a link of page.ts inside a sentence
export type LinkTo = (
  target: "gettingStarted" | "author" | "yourSpotify",
  text: string,
) => string;

const en = {
  // As the page in the other language names it and offers it
  language: "English",
  offer: "This page exists in English",
  title: "Music Metrics, your Spotify listening in numbers",
  description:
    "Music Metrics records what you play on Spotify and turns it into statistics: top songs and artists, listening habits, musical age and a recap of your year.",
  login: "Log in",
  headline: "Everything you listen to on Spotify, in numbers",
  lead: "Music Metrics records what you play and turns it into statistics: your top songs and artists, your habits, and a recap of your year.",
  loginWithSpotify: "Log in with Spotify",
  access: (link: LinkTo) =>
    `Spotify only opens this app to a few accounts. If yours is turned away, you can ${link("gettingStarted", "host your own")}.`,
  homeAlt:
    "The home page: the songs, the time and the artists listened to over the year, the best artist and the best song",
  invented: "The artists and the listens of these screens are invented.",
  shown: [
    {
      image: "recap",
      title: "Your year, told back",
      text: "On 1 December the recap opens: the top songs and artists, the months, the discoveries you still play, and a letter to sum it all up. An image of it is ready to share.",
      alt: "The recap of the year on a phone",
    },
    {
      image: "artist",
      title: "You and every artist",
      text: "Every artist has a page: your first and last listens, the months they led your listening, the weeks you played them far more than usual, and the hours you play them.",
      alt: "The page of an artist on a phone",
    },
    {
      image: "taste",
      title: "What your taste says about you",
      text: "Your genres, each with the artists you play the most, and the years your songs came out. They give your musical age: the age of someone who was 17 back then.",
      alt: "The genres and the musical age on a phone",
    },
  ],
  alsoTitle: "And also",
  also: [
    [
      "Any period",
      "Today, this week, this year, since the first listen or between two dates, for your tops as for your stats.",
    ],
    [
      "The whole history",
      "Every listen, the latest first, to search or narrow to a genre.",
    ],
    [
      "Habits",
      "A calendar of your days, your busiest hours and your streaks of days in a row.",
    ],
    [
      "Discoveries",
      "The artists and the songs you heard for the first time, and the artists back after a break.",
    ],
    ["On this day", "What you were playing on the same date in earlier years."],
    [
      "Podcasts and audiobooks",
      "A page for each, apart from the music, from the files Spotify gives you.",
    ],
    [
      "Playlists",
      "A top or a list of forgotten songs becomes a private Spotify playlist in a tap.",
    ],
    [
      "On your phone",
      "It installs like an app, and opens offline with the statistics last seen.",
    ],
  ],
  howTitle: "How it works",
  steps: [
    [
      "Log in with your Spotify account",
      "The app reads your profile and what you played recently. It plays a song or creates a playlist only when you ask.",
    ],
    [
      "Listen as usual",
      "Your listens are retrieved every 10 minutes, whatever the device you play them on.",
    ],
    [
      "Bring your past listens",
      "Ask Spotify for your data and import the files: the last year, or everything since you opened your account.",
    ],
  ],
  footer: (link: LinkTo) =>
    `A personal project by ${link("author", "Baptiste Miramont")}, open source, not affiliated with Spotify. Forked from ${link("yourSpotify", "Your Spotify")}.`,
  code: "Source code on GitHub",
};

const fr: typeof en = {
  language: "Français",
  offer: "Cette page existe en français",
  title: "Music Metrics, tes écoutes Spotify en chiffres",
  description:
    "Music Metrics enregistre ce que tu écoutes sur Spotify et en fait des stats : tops de titres et d'artistes, habitudes, âge musical et bilan de l'année.",
  login: "Se connecter",
  headline: "Tout ce que tu écoutes sur Spotify, en chiffres",
  lead: "Music Metrics enregistre ce que tu écoutes et en fait des stats : tes titres et tes artistes préférés, tes habitudes et le bilan de ton année.",
  loginWithSpotify: "Se connecter avec Spotify",
  access: (link) =>
    `Spotify n'ouvre cette app qu'à quelques comptes. Si le tien est refusé, tu peux ${link("gettingStarted", "héberger la tienne")}.`,
  homeAlt:
    "L'accueil : les titres, le temps et les artistes écoutés sur l'année, le meilleur artiste et le meilleur titre",
  invented: "Les artistes et les écoutes de ces écrans sont inventés.",
  shown: [
    {
      image: "recap",
      title: "Ton année, racontée",
      text: "Le 1er décembre, le bilan s'ouvre : les tops, les mois, les découvertes que tu écoutes encore et une lettre qui résume le tout. Son image est prête à partager.",
      alt: "Le bilan de l'année sur un téléphone",
    },
    {
      image: "artist",
      title: "Toi et chaque artiste",
      text: "Chaque artiste a sa page : ta première et ta dernière écoute, les mois où il a dominé les autres, les semaines où tu l'as écouté bien plus que d'habitude et les heures où tu l'écoutes.",
      alt: "La page d'un artiste sur un téléphone",
    },
    {
      image: "taste",
      title: "Ce que tes goûts disent de toi",
      text: "Tes genres, chacun avec les artistes que tu écoutes le plus, et les années de sortie de tes titres. Elles donnent ton âge musical : celui de quelqu'un qui avait 17 ans à l'époque.",
      alt: "Les genres et l'âge musical sur un téléphone",
    },
  ],
  alsoTitle: "Et aussi",
  also: [
    [
      "Toutes les périodes",
      "Aujourd'hui, cette semaine, cette année, depuis la première écoute ou entre deux dates, pour tes tops comme pour tes stats.",
    ],
    [
      "Tout l'historique",
      "Chaque écoute, la plus récente d'abord, avec une recherche et un filtre par genre.",
    ],
    [
      "Les habitudes",
      "Le calendrier de tes journées, tes heures les plus chargées et tes séries de jours d'affilée.",
    ],
    [
      "Les découvertes",
      "Les artistes et les titres entendus pour la première fois, et les artistes de retour après une pause.",
    ],
    ["Ce jour-là", "Ce que tu écoutais à la même date les années précédentes."],
    [
      "Podcasts et livres audio",
      "Une page pour chacun, à part de la musique, à partir des fichiers que Spotify te donne.",
    ],
    [
      "Les playlists",
      "Un top ou une liste de titres oubliés devient une playlist Spotify privée d'une touche.",
    ],
    [
      "Sur ton téléphone",
      "Elle s'installe comme une app et s'ouvre hors ligne sur les dernières stats vues.",
    ],
  ],
  howTitle: "Comment ça marche",
  steps: [
    [
      "Connecte ton compte Spotify",
      "L'app lit ton profil et ce que tu as écouté récemment. Elle ne lance un titre et ne crée une playlist que si tu le demandes.",
    ],
    [
      "Écoute comme d'habitude",
      "Tes écoutes sont récupérées toutes les 10 minutes, quel que soit l'appareil.",
    ],
    [
      "Ajoute tes écoutes passées",
      "Demande tes données à Spotify et importe les fichiers : la dernière année, ou tout depuis la création de ton compte.",
    ],
  ],
  footer: (link) =>
    `Un projet personnel de ${link("author", "Baptiste Miramont")}, open source, sans lien avec Spotify. Un fork de ${link("yourSpotify", "Your Spotify")}.`,
  code: "Code source sur GitHub",
};

export type LandingTexts = typeof en;

export const landingTexts: Record<Language, LandingTexts> = { en, fr };
