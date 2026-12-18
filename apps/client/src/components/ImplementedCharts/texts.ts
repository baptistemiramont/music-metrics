import { translated } from "../../services/language";
import { formatNumber, plural } from "../../services/numbers";

// The items the chart of the hours of the day ranks
type Kind = "artists" | "albums" | "tracks";

const en = {
  artistListeningRepartition: { title: "Artist listening distribution" },
  averageAlbumReleaseDate: { title: "Average album release date" },
  averageNumberArtistPer: {
    title: "Average feats per song",
    artists: (count: number) => plural(count, "artist"),
  },
  bestArtistsBar: {
    title: "Best artists",
    songs: (count: number) => `${formatNumber(count)} songs`,
  },
  // The English names of the items are their keys
  bestOfHour: {
    elements: { artists: "artists", albums: "albums", tracks: "tracks" },
    title: (element: Kind) => `Best ${element} for hour of day`,
    tooltip: (element: Kind, hour: string) =>
      `${formatNumber(20)} most listened ${element} at ${hour}`,
  },
  differentArtistsListenedPer: {
    title: "Different artists listened",
    artists: (count: number) => `${formatNumber(count)} artists`,
  },
  listeningRepartition: {
    title: "Listening distribution over day",
    songs: (count: number) => `${formatNumber(count)} songs`,
  },
  songsListenedPer: {
    title: "Songs listened",
    songs: (count: number) => `${formatNumber(count)} songs`,
  },
  timeListenedPer: { title: "Time listened" },
};

const FRENCH_ELEMENTS = {
  artists: "artistes",
  albums: "albums",
  tracks: "titres",
};

const fr: typeof en = {
  artistListeningRepartition: { title: "Répartition de l'écoute par artiste" },
  averageAlbumReleaseDate: { title: "Année de sortie moyenne des albums" },
  averageNumberArtistPer: {
    title: "Nombre moyen d'artistes par titre",
    artists: (count) => plural(count, "artiste"),
  },
  bestArtistsBar: {
    title: "Top artistes",
    songs: (count) => plural(count, "écoute"),
  },
  bestOfHour: {
    elements: FRENCH_ELEMENTS,
    title: (element) => `Top ${FRENCH_ELEMENTS[element]} heure par heure`,
    tooltip: (element, hour) =>
      `Les ${formatNumber(20)} ${FRENCH_ELEMENTS[element]} les plus écoutés à ${hour}`,
  },
  differentArtistsListenedPer: {
    title: "Artistes différents écoutés",
    artists: (count) => plural(count, "artiste"),
  },
  listeningRepartition: {
    title: "Répartition de l'écoute sur la journée",
    songs: (count) => plural(count, "écoute"),
  },
  songsListenedPer: {
    title: "Titres écoutés",
    songs: (count) => plural(count, "titre"),
  },
  timeListenedPer: { title: "Temps d'écoute" },
};

export const texts = translated(en, fr);
