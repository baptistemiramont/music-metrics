import { translated } from "../../services/language";
import { formatNumber } from "../../services/numbers";

const en = {
  stats: {
    neverListened:
      "You never listened to this artist, might be someone else registered",
    rankLoading: "Artist rank is loading",
    songsListened: (count: number): string =>
      count === 1 ? "song listened" : "songs listened",
    featured: (count: number) => `${formatNumber(count)} as featured`,
    mostListenedTracks: "Most listened tracks",
    mostListenedAlbums: "Most listened albums",
    noSongs: "No song listened",
    noAlbums: "No album listened",
    albumCover: "album cover",
    times: (count: number) => `${formatNumber(count)} times`,
  },
  firstAndLast: {
    title: "First and last time listened",
    albumCover: "album cover",
    cover: "cover",
    last: (date: string) => `Last listened on ${date}`,
    first: (date: string) => `First listened on ${date}`,
  },
  menu: {
    link: "Link to a Spotify artist",
    unlink: (name: string) => `Unlink local ${name}`,
    blacklist: "Blacklist",
    unblacklist: "Unblacklist",
    createPlaylist: "Create playlist",
  },
  linkDialog: {
    title: (name: string) => `Link ${name} to a Spotify artist`,
    text: "Its local files will count for the artist you choose, as if you listened to them on Spotify.",
  },
};

const fr: typeof en = {
  stats: {
    neverListened:
      "Tu n'as jamais écouté cet artiste, quelqu'un d'autre inscrit ici l'a peut-être fait",
    rankLoading: "Chargement du classement de l'artiste",
    songsListened: (count) => (count < 2 ? "titre écouté" : "titres écoutés"),
    featured: (count) =>
      `dont ${formatNumber(count)} en tant qu'artiste invité`,
    mostListenedTracks: "Titres les plus écoutés",
    mostListenedAlbums: "Albums les plus écoutés",
    noSongs: "Aucun titre écouté",
    noAlbums: "Aucun album écouté",
    albumCover: "pochette de l'album",
    times: (count) => `${formatNumber(count)} fois`,
  },
  firstAndLast: {
    title: "Première et dernière écoute",
    albumCover: "pochette de l'album",
    cover: "pochette",
    last: (date) => `Dernière écoute : ${date}`,
    first: (date) => `Première écoute : ${date}`,
  },
  menu: {
    link: "Lier à un artiste Spotify",
    unlink: (name) => `Délier l'artiste local ${name}`,
    blacklist: "Exclure des stats",
    unblacklist: "Réintégrer aux stats",
    createPlaylist: "Créer une playlist",
  },
  linkDialog: {
    title: (name) => `Lier ${name} à un artiste Spotify`,
    text: "Ses fichiers locaux compteront pour l'artiste que tu choisis, comme si tu les avais écoutés sur Spotify.",
  },
};

export const texts = translated(en, fr);
