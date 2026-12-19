import type { Listened } from "../../services/apis/recap";
import { translated } from "../../services/language";
import { formatNumber, formatPercent, plural } from "../../services/numbers";
import { Measure } from "../../services/timeline";

const MINUTE_MS = 60_000;

// The listens, or the minutes listened when the account measures time
const countOrMinutes = ({ listens, durationMs }: Listened, measure: Measure) =>
  measure === "number" ? listens : Math.floor(durationMs / MINUTE_MS);

const en = {
  subtitle:
    "The genres and the release years of what you listened to over the time span on the right",
  musicalAge: {
    title: "Musical age",
    info: (age: number) =>
      `The age of someone who was ${age} in the median release year of your listens: the music of our late teens is the one we tend to love most`,
    empty: "No release year known for this period",
    // After the age, apart. 17 at least, the age of the newest songs.
    unit: "years old",
    median: (measure: Measure, year: number) =>
      `Half of your ${measure === "number" ? "listens" : "time listened"} came out in ${year} or before`,
  },
  ageOverTime: {
    title: "Musical age over time",
    age: (age: number) => `${age} years old`,
    median: (year: number) => `median ${year}`,
  },
  releaseYears: {
    title: "Release years",
    value: (value: number, measure: Measure) =>
      `${formatNumber(value)} ${measure === "number" ? "listens" : "min"}`,
    median: "median",
    medianLine: (year: number) => `Median ${year}`,
    hint: "Click a year to see its songs and albums",
  },
  releaseYear: {
    title: (year: number) => `Released in ${year}`,
    close: "Close",
    songs: "Songs",
    albums: "Albums",
    empty: {
      songs: "No song of this year listened to",
      albums: "No album of this year listened to",
    },
    value: (item: Listened, measure: Measure) =>
      en.releaseYears.value(countOrMinutes(item, measure), measure),
  },
  decades: { title: "Decades over time" },
  topGenres: {
    title: "Top genres",
    info: (known: number, measure: Measure) =>
      `The genres of the main artist of each listen, known for ${formatPercent(known)} of the ${measure === "number" ? "listens" : "time listened"}`,
    empty: "No genre known for this period",
  },
};

const fr: typeof en = {
  subtitle:
    "Les genres et les années de sortie de ce que tu as écouté sur la période choisie à droite",
  musicalAge: {
    title: "Âge musical",
    info: (age) =>
      `L'âge de quelqu'un qui avait ${age} ans l'année de sortie médiane de tes écoutes : la musique de la fin de l'adolescence est souvent celle qu'on aime le plus`,
    empty: "Aucune année de sortie connue sur cette période",
    unit: "ans",
    median: (measure, year) =>
      measure === "number"
        ? `La moitié de tes écoutes portent sur des titres sortis en ${year} ou avant`
        : `La moitié de ton temps d'écoute porte sur des titres sortis en ${year} ou avant`,
  },
  ageOverTime: {
    title: "Âge musical au fil du temps",
    age: (age) => plural(age, "an"),
    median: (year) => `médiane ${year}`,
  },
  releaseYears: {
    title: "Années de sortie",
    value: (value, measure) =>
      measure === "number"
        ? plural(value, "écoute")
        : `${formatNumber(value)} min`,
    median: "médiane",
    medianLine: (year) => `Médiane ${year}`,
    hint: "Clique sur une année pour voir ses titres et ses albums",
  },
  releaseYear: {
    title: (year) => `Sortis en ${year}`,
    close: "Fermer",
    songs: "Titres",
    albums: "Albums",
    empty: {
      songs: "Aucun titre de cette année écouté",
      albums: "Aucun album de cette année écouté",
    },
    value: (item, measure) =>
      fr.releaseYears.value(countOrMinutes(item, measure), measure),
  },
  decades: { title: "Décennies au fil du temps" },
  topGenres: {
    title: "Top genres",
    info: (known, measure) =>
      `Les genres de l'artiste principal de chaque écoute, connus pour ${formatPercent(known)} ${measure === "number" ? "des écoutes" : "du temps d'écoute"}`,
    empty: "Aucun genre connu sur cette période",
  },
};

export const texts = translated(en, fr);
