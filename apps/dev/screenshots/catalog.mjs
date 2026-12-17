// The invented artists, albums and songs of the screenshots of the readme,
// shaped as Spotify gives them, with their pictures drawn in SVG
import { createHash } from "node:crypto";

// Their pictures are served by the page itself, which its policy allows
const picturePath = (kind, id) => `/covers/${kind}/${id}.svg`;

// The same id for the same name on every run
function spotifyId(kind, name) {
  const digits =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const bytes = createHash("sha256").update(`${kind}:${name}`).digest();
  return Array.from(bytes.subarray(0, 22), (b) => digits[b % 62]).join("");
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">${body}</svg>`;
const rect = (fill) => `<rect width="640" height="640" fill="${fill}"/>`;
const circle = (x, y, r, fill) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

const portrait = ([background, head, body]) =>
  svg(
    rect(background) +
      circle(320, 250, 110, head) +
      `<path d="M110 640C110 470 210 400 320 400S530 470 530 640Z" fill="${body}"/>`,
  );

const covers = {
  waves: ([background, moon, ...bands]) =>
    rect(background) +
    circle(470, 170, 48, moon) +
    bands
      .map((fill, i) => {
        const y = 300 + i * 80;
        return `<path d="M0 ${y}C160 ${y - 50} 320 ${y + 50} 480 ${y}S640 ${y - 40} 640 ${y - 40}V640H0Z" fill="${fill}"/>`;
      })
      .join(""),
  blocks: ([background, first, second, dot]) =>
    rect(background) +
    `<rect x="120" y="110" width="270" height="270" fill="${first}"/>` +
    `<rect x="250" y="250" width="270" height="270" fill="${second}"/>` +
    circle(320, 320, 34, dot),
  bars: ([background, ...colors]) =>
    rect(background) +
    [300, 440, 360, 500, 280, 420, 340]
      .map(
        (height, i) =>
          `<rect x="${73 + i * 74}" y="${320 - height / 2}" width="50" height="${height}" rx="25" fill="${colors[i % colors.length]}"/>`,
      )
      .join(""),
  sunset: ([sky, sun, ...stripes]) =>
    rect(sky) +
    circle(440, 230, 90, sun) +
    stripes
      .map(
        (fill, i) =>
          `<path d="M0 ${330 + i * 78}Q320 ${290 + i * 78} 640 ${330 + i * 78}V640H0Z" fill="${fill}"/>`,
      )
      .join(""),
  triangle: ([background, shape, eye, pupil]) =>
    rect(background) +
    `<path d="M320 90L560 530H80Z" fill="${shape}"/>` +
    circle(320, 390, 80, eye) +
    circle(320, 390, 34, pupil),
  dots: ([background, ...colors]) =>
    rect(background) +
    Array.from({ length: 16 }, (_, i) => {
      const [x, y] = [125 + (i % 4) * 130, 125 + Math.floor(i / 4) * 130];
      return circle(x, y, 26 + ((i * 7) % 4) * 8, colors[i % colors.length]);
    }).join(""),
  grid: ([background, ...colors]) =>
    rect(background) +
    Array.from({ length: 25 }, (_, i) =>
      circle(
        96 + (i % 5) * 112,
        96 + Math.floor(i / 5) * 112,
        30,
        colors[(i + Math.floor(i / 5)) % colors.length],
      ),
    ).join(""),
  squares: ([background, first, second]) =>
    rect(background) +
    `<rect x="90" y="90" width="300" height="300" rx="16" fill="${first}"/>` +
    `<rect x="250" y="250" width="300" height="300" rx="16" fill="${second}"/>`,
  stripes: ([background, ...colors]) =>
    rect(background) +
    colors
      .map(
        (fill, i) =>
          `<path d="M${-200 + i * 210} 640L${120 + i * 210} 0H${210 + i * 210}L${-110 + i * 210} 640Z" fill="${fill}"/>`,
      )
      .join(""),
  sun: ([sky, sun, ground]) =>
    rect(sky) +
    circle(320, 380, 170, sun) +
    `<rect y="380" width="640" height="260" fill="${ground}"/>`,
  rings: ([background, ...colors]) =>
    rect(background) +
    colors
      .map(
        (stroke, i) =>
          `<circle cx="320" cy="320" r="${230 - i * 70}" fill="none" stroke="${stroke}" stroke-width="34"/>`,
      )
      .join(""),
  arches: ([background, ...colors]) =>
    rect(background) +
    colors
      .map(
        (fill, i) =>
          `<path d="M${100 + i * 60} 560A${220 - i * 60} ${220 - i * 60} 0 0 1 ${540 - i * 60} 560Z" fill="${fill}"/>`,
      )
      .join(""),
  orbit: ([background, planet, ring, moon]) =>
    rect(background) +
    circle(320, 320, 130, planet) +
    `<ellipse cx="320" cy="320" rx="250" ry="70" fill="none" stroke="${ring}" stroke-width="18" transform="rotate(-20 320 320)"/>` +
    circle(520, 170, 30, moon),
};

// A song: its name, its length in seconds, how much it is played next to the
// other songs of its artist and the artists it features
const artists = [
  {
    name: "Velvet Cartography",
    genres: ["dream pop", "shoegaze"],
    portrait: ["#141b3d", "#3fb6f5", "#f2a7ea"],
    albums: [
      {
        name: "Low Tide Atlas",
        released: "2019-03-15",
        cover: ["waves", "#151a3b", "#f2a7ea", "#2b3a7a", "#6a5fc9", "#b77fe0"],
        songs: [
          ["Low Tide Atlas", 254, 150],
          ["Every Island", 231, 80],
          ["Salt Roads", 268, 22, ["Delphine Okoro"]],
          ["Harbour Lights Out", 302, 18],
          ["Undertow", 245, 14],
        ],
      },
      {
        name: "Contour Lines",
        released: "2023-10-06",
        cover: ["blocks", "#121633", "#3fb6f5", "#e7a6f0", "#0d0f1f"],
        songs: [
          ["Contour Lines", 219, 38],
          ["The Map Is Wrong", 243, 36],
          ["Lanterns on the Ridge", 287, 20],
          ["Scale One to One", 199, 12],
          ["Elevation", 261, 10],
        ],
      },
    ],
  },
  {
    name: "Kilowatt Garden",
    genres: ["synthpop", "electronica"],
    portrait: ["#0f3d2a", "#57d68d", "#f4f1e8"],
    albums: [
      {
        name: "Solar Noon",
        released: "2025-04-11",
        cover: ["bars", "#0b2a1c", "#c6f432", "#57d68d", "#f4d35e", "#3fb6f5"],
        songs: [
          ["Solar Noon", 207, 100],
          ["Greenhouse Effect", 233, 30],
          ["Photosynthesis", 198, 25],
          ["Night Bloom", 276, 18],
          ["Compost", 241, 8],
        ],
      },
    ],
  },
  {
    name: "Ostrich Parade",
    genres: ["indie rock"],
    portrait: ["#4a1f12", "#f39a4c", "#f6d7b0"],
    albums: [
      {
        name: "Tall and Nervous",
        released: "2016-06-03",
        cover: [
          "sunset",
          "#f7e3c4",
          "#f2c14e",
          "#e98a3c",
          "#c2562a",
          "#8c3a1e",
          "#5a2614",
        ],
        songs: [
          ["Tall and Nervous", 189, 100],
          ["Head in the Sand", 203, 55],
          ["Feathers Everywhere", 176, 35],
          ["Long Legs", 214, 20],
        ],
      },
    ],
  },
  {
    name: "Sable Quartet",
    genres: ["jazz", "chamber jazz"],
    portrait: ["#1d2a4a", "#f2c14e", "#3a64d8"],
    albums: [
      {
        name: "Tangent",
        released: "2011-09-23",
        cover: ["triangle", "#203a8a", "#7fb2ff", "#f2c14e", "#10173a"],
        songs: [
          ["Tangent", 344, 100],
          ["Secant", 412, 40],
          ["Unit Circle", 389, 30],
        ],
      },
    ],
  },
  {
    name: "The Tuesday Committee",
    genres: ["indie pop"],
    portrait: ["#161616", "#f25c54", "#f7f7f2"],
    albums: [
      {
        name: "Minutes of the Meeting",
        released: "2021-02-19",
        cover: ["dots", "#0e0e10", "#f25c54", "#f7f7f2", "#f2c14e"],
        songs: [
          ["Any Other Business", 198, 100],
          ["Apologies for Absence", 224, 40],
          ["Quorum", 187, 30],
          ["Motion Carried", 205, 25],
        ],
      },
    ],
  },
  {
    name: "Pixel Monsoon",
    genres: ["chiptune", "electronica"],
    portrait: ["#2a0f3d", "#b7f26b", "#e05ad0"],
    albums: [
      {
        name: "Cloud Backup",
        released: "2024-08-30",
        cover: ["grid", "#3a0f55", "#b7f26b", "#e05ad0"],
        songs: [
          ["Cloud Backup", 182, 100],
          ["Low Battery", 167, 45],
          ["Sync Error", 194, 30],
        ],
      },
    ],
  },
  {
    name: "Delphine Okoro",
    genres: ["neo soul"],
    portrait: ["#5a2a12", "#f6a04d", "#f7c9c0"],
    albums: [
      {
        name: "Slow Division",
        released: "2022-05-13",
        cover: ["squares", "#7a3414", "#f2b33d", "#f4a3a0"],
        songs: [
          ["Slow Division", 266, 100],
          ["Long Multiplication", 291, 45],
          ["Remainder", 238, 35],
        ],
      },
    ],
  },
  {
    name: "Harbor Static",
    genres: ["post-rock"],
    portrait: ["#0f2c33", "#7ad3d8", "#e9f2f2"],
    albums: [
      {
        name: "Signal Flags",
        released: "2008-11-07",
        cover: ["stripes", "#0f2c33", "#7ad3d8", "#e9f2f2", "#f25c54"],
        songs: [
          ["Signal Flags", 421, 100],
          ["Foghorn", 388, 50],
          ["Tidal Clock", 455, 35],
        ],
      },
    ],
  },
  {
    name: "Juniper Hale",
    genres: ["folk", "singer-songwriter"],
    portrait: ["#2f3a1c", "#d9c27a", "#9cbf6b"],
    albums: [
      {
        name: "Kindling",
        released: "2018-10-12",
        cover: ["sun", "#f4ead2", "#e9783a", "#2f3a1c"],
        songs: [
          ["Kindling", 213, 100],
          ["Woodsmoke", 241, 50],
          ["First Frost", 198, 40],
        ],
      },
    ],
  },
  {
    name: "Moth Engine",
    genres: ["krautrock"],
    portrait: ["#1a1a1a", "#e8e2d0", "#8a7f6a"],
    albums: [
      {
        name: "Night Shift",
        released: "1998-04-20",
        cover: ["rings", "#141414", "#e8e2d0", "#c9a24a", "#6b6150"],
        songs: [
          ["Night Shift", 362, 100],
          ["Porch Light", 318, 45],
          ["Wingbeat", 402, 30],
        ],
      },
    ],
  },
  {
    name: "Copper Lanes",
    genres: ["city pop"],
    portrait: ["#3d1f2e", "#f5b38a", "#c76b98"],
    albums: [
      {
        name: "Overpass",
        released: "1987-07-25",
        cover: ["arches", "#3d1f2e", "#f5b38a", "#c76b98", "#7a3b63"],
        songs: [
          ["Overpass", 247, 100],
          ["Neon Rain", 263, 50],
          ["Last Train Home", 229, 35],
        ],
      },
    ],
  },
  {
    name: "Second Floor Orbit",
    genres: ["lo-fi", "bedroom pop"],
    portrait: ["#13233f", "#ffd6a5", "#6c8cff"],
    albums: [
      {
        name: "Ceiling Fan",
        released: "2025-03-06",
        cover: ["orbit", "#13233f", "#ffd6a5", "#6c8cff", "#f7f7f2"],
        songs: [
          ["Ceiling Fan", 156, 100],
          ["Stairwell", 171, 45],
          ["Landing", 143, 30],
        ],
      },
    ],
  },
];

const spotifyFields = (kind, id) => ({
  external_urls: { spotify: `https://open.spotify.com/${kind}/${id}` },
  href: `https://api.spotify.com/v1/${kind}s/${id}`,
  id,
  type: kind,
  uri: `spotify:${kind}:${id}`,
});

// Every size Spotify gives, one picture drawn for all of them
const images = (url) =>
  [640, 300, 64].map((size) => ({ url, width: size, height: size }));

// The documents of the database, the pictures by their path, and the songs
// with how much each is played next to the others of its artist
export function inventCatalog() {
  const pictures = new Map();
  const artistIds = new Map(
    artists.map(({ name }) => [name, spotifyId("artist", name)]),
  );
  const documents = { artists: [], albums: [], tracks: [] };
  const songs = [];

  for (const artist of artists) {
    const artistId = artistIds.get(artist.name);
    const portraitPath = picturePath("artist", artistId);
    pictures.set(portraitPath, portrait(artist.portrait));
    documents.artists.push({
      ...spotifyFields("artist", artistId),
      name: artist.name,
      genres: artist.genres,
      images: images(portraitPath),
    });

    for (const album of artist.albums) {
      const albumId = spotifyId("album", album.name);
      const [shape, ...colors] = album.cover;
      const coverPath = picturePath("album", albumId);
      pictures.set(coverPath, svg(covers[shape](colors)));
      documents.albums.push({
        ...spotifyFields("album", albumId),
        album_type: "album",
        artists: [artistId],
        copyrights: [],
        genres: [],
        images: images(coverPath),
        name: album.name,
        release_date: album.released,
        release_date_precision: "day",
      });

      album.songs.forEach(([name, seconds, weight, featured = []], i) => {
        const trackId = spotifyId("track", name);
        const track = {
          ...spotifyFields("track", trackId),
          album: albumId,
          artists: [artistId, ...featured.map((f) => artistIds.get(f))],
          disc_number: 1,
          duration_ms: seconds * 1000 + ((i * 337) % 1000),
          explicit: false,
          is_local: false,
          isrc: `ZZRDM${album.released.slice(2, 4)}${String(songs.length).padStart(5, "0")}`,
          name,
          preview_url: null,
          track_number: i + 1,
        };
        documents.tracks.push(track);
        songs.push({ artist: artist.name, track, weight });
      });
    }
  }
  return { documents, pictures, songs, artistIds };
}
