import { SpokenKind } from "@music-metrics/contract";
import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  subtitle: {
    podcast:
      "The podcasts you listened to over the time span on the right, apart from your music",
    audiobook:
      "The audiobooks you listened to over the time span on the right, apart from your music",
  } satisfies Record<SpokenKind, string>,
  time: "Time listened",
  until: (date: string) => `Last play imported: ${date}`,
  titles: { podcast: "Podcasts", audiobook: "Audiobooks" },
  titlesLegend: "Played in this period",
  parts: { podcast: "Episodes", audiobook: "Chapters" },
  partsLegend: "Each counted once, however many times you resumed it",
  countOfParts: {
    podcast: (n: number) => plural(n, "episode"),
    audiobook: (n: number) => plural(n, "chapter"),
  },
  top: { podcast: "Top podcasts", audiobook: "Top audiobooks" },
  topInfo: "Ranked by the time you listened to them",
  plays: "Last plays",
  empty: {
    podcast: "No podcast in this period",
    audiobook: "No audiobook in this period",
  },
  never: { podcast: "No podcast yet", audiobook: "No audiobook yet" },
  explain:
    "Spotify gives the podcasts and the audiobooks in the files of your history only. Ask for them, then import them in the settings: those you imported before can be imported again, nothing is counted twice.",
  import: "Import files",
};

const fr: typeof en = {
  subtitle: {
    podcast:
      "Les podcasts que tu as écoutés sur la période à droite, à part de ta musique",
    audiobook:
      "Les livres audio que tu as écoutés sur la période à droite, à part de ta musique",
  },
  time: "Temps d'écoute",
  until: (date: string) => `Dernière écoute importée : ${date}`,
  titles: { podcast: "Podcasts", audiobook: "Livres audio" },
  titlesLegend: "Écoutés sur cette période",
  parts: { podcast: "Épisodes", audiobook: "Chapitres" },
  partsLegend: "Chacun compté une fois, même repris plusieurs fois",
  countOfParts: {
    podcast: (n: number) => plural(n, "épisode"),
    audiobook: (n: number) => plural(n, "chapitre"),
  },
  top: { podcast: "Top podcasts", audiobook: "Top livres audio" },
  topInfo: "Classés par temps d'écoute",
  plays: "Dernières écoutes",
  empty: {
    podcast: "Aucun podcast sur cette période",
    audiobook: "Aucun livre audio sur cette période",
  },
  never: {
    podcast: "Pas encore de podcast",
    audiobook: "Pas encore de livre audio",
  },
  explain:
    "Spotify ne donne les podcasts et les livres audio que dans les fichiers de ton historique. Demande-les, puis importe-les dans les réglages : ceux que tu as déjà importés peuvent l'être de nouveau, rien n'est compté deux fois.",
  import: "Importer des fichiers",
};

export const texts = translated(en, fr);
