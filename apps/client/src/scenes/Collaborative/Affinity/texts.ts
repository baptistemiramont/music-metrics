import { CollaborativeMode } from "@music-metrics/contract";
import { translated } from "../../../services/language";

const en = {
  // The explanation of the modes, with the words in bold apart
  help: {
    intro:
      "The affinity represents the probability the user like the same songs. The affinity feature comes with two ",
    modes: "modes",
    introEnd: ":",
    average:
      ": bases the ranking on the average of the proportion each people listening to a specific element. If A listens to a song 50% of his time, B 25% and C 0%, the average will be 25%, thus ranking higher than A 12%, B 12% and C 12%.",
    minima:
      ": bases the ranking on the minimal proportion of each people listening to a specific element. If A listens to a song 50% of his time, B 25% and C 0%, the minima will be 0%, thus ranking lower than A 100% B 5% and C 1%.",
    conclusion:
      "Average can mean that the top songs will satisfy a lot some people while minima means that the top songs will be known by everyone but not enjoyed as much for everyone.",
  },
  modes: {
    [CollaborativeMode.MINIMA]: "Minima",
    [CollaborativeMode.AVERAGE]: "Average",
  },
  affinity: {
    subtitle: "Compute the affinity you have with somebody using Music Metrics",
    users: "Users",
    mode: "Mode",
    type: "Type",
    songs: "Songs",
    albums: "Albums",
    artists: "Artists",
    interval: "Interval",
    compute: "Calculate affinity",
  },
  results: {
    loading: "Loading your data",
    byAlbum: "Affinity by album",
    byArtist: "Affinity by artist",
    bySong: "Affinity by song",
    // The name of a mode within a sentence
    modeNames: {
      [CollaborativeMode.MINIMA]: "minima",
      [CollaborativeMode.AVERAGE]: "average",
    },
    subtitle: (users: string, mode: string | undefined, interval: string) =>
      `Affinity computed between ${users} in ${mode} mode, from ${interval}`,
    // Before the name of the user, in bold
    enjoyedBy: "Most enjoyed by",
    albumCover: "cover",
    artistCover: "cover",
  },
};

const fr: typeof en = {
  help: {
    intro:
      "L'affinité représente la probabilité que les personnes choisies aiment les mêmes titres. Elle se calcule selon deux ",
    modes: "modes",
    introEnd: " :",
    average:
      " : classe les éléments selon la moyenne de la part d'écoute que chacun leur consacre. Si A écoute un titre 50 % de son temps, B 25 % et C 0 %, la moyenne vaut 25 %, ce qui le classe devant un titre écouté 12 % du temps par A, par B et par C.",
    minima:
      " : classe les éléments selon la plus petite part d'écoute que l'un d'entre eux leur consacre. Si A écoute un titre 50 % de son temps, B 25 % et C 0 %, le minimum vaut 0 %, ce qui le classe derrière un titre écouté 100 % du temps par A, 5 % par B et 1 % par C.",
    conclusion:
      "Avec la moyenne, les premiers titres peuvent ravir certaines personnes bien plus que d'autres. Avec le minimum, ils sont connus de tout le monde, sans forcément plaire autant à chacun.",
  },
  modes: {
    [CollaborativeMode.MINIMA]: "Minimum",
    [CollaborativeMode.AVERAGE]: "Moyenne",
  },
  affinity: {
    subtitle: "Calcule ton affinité avec quelqu'un qui utilise Music Metrics",
    users: "Utilisateurs",
    mode: "Mode",
    type: "Type",
    songs: "Titres",
    albums: "Albums",
    artists: "Artistes",
    interval: "Période",
    compute: "Calculer l'affinité",
  },
  results: {
    loading: "Chargement de tes données",
    byAlbum: "Affinité par album",
    byArtist: "Affinité par artiste",
    bySong: "Affinité par titre",
    modeNames: {
      [CollaborativeMode.MINIMA]: "minimum",
      [CollaborativeMode.AVERAGE]: "moyenne",
    },
    subtitle: (users: string, mode: string | undefined, interval: string) =>
      `Affinité calculée entre ${users} en mode ${mode}, ${interval}`,
    enjoyedBy: "Surtout écouté par",
    albumCover: "pochette",
    artistCover: "photo",
  },
};

export const texts = translated(en, fr);

// The name of the mode of an address within a sentence, the address's own
// when it names none
export const modeName = (mode: string | undefined) =>
  texts().results.modeNames[mode as CollaborativeMode] ?? mode;
