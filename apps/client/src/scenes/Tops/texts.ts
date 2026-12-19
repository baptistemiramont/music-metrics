import { translated } from "../../services/language";

const en = {
  // The tabs from a top to another
  tabs: { songs: "Songs", artists: "Artists", albums: "Albums" },
  songs: {
    subtitle: "Here are the songs you listened to the most",
    search: "Search the songs",
  },
  albums: {
    subtitle: "Here are the albums you listened to the most",
    search: "Search the albums",
    cover: "Album cover",
  },
  artists: {
    subtitle: "Here are the artists you listened to the most",
    search: "Search the artists",
    cover: "Artist cover",
  },
  // The titles of the columns, those of the empty ones read aloud
  columns: {
    cover: "cover",
    title: "Title",
    albumName: "Album name",
    artistName: "Artist name",
    genres: "Genres",
    duration: "Duration",
    count: "Count",
    total: "Total",
    options: "option-menu",
  },
};

const fr: typeof en = {
  tabs: { songs: "Titres", artists: "Artistes", albums: "Albums" },
  songs: {
    subtitle: "Voici les titres que tu as le plus écoutés",
    search: "Rechercher un titre",
  },
  albums: {
    subtitle: "Voici les albums que tu as le plus écoutés",
    search: "Rechercher un album",
    cover: "Pochette de l'album",
  },
  artists: {
    subtitle: "Voici les artistes que tu as le plus écoutés",
    search: "Rechercher un artiste",
    cover: "Photo de l'artiste",
  },
  columns: {
    cover: "pochette",
    title: "Titre",
    albumName: "Album",
    artistName: "Artiste",
    genres: "Genres",
    duration: "Durée",
    count: "Écoutes",
    total: "Total",
    options: "menu des options",
  },
};

export const texts = translated(en, fr);
