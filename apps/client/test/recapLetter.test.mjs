import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import { letterText, recapLetter } from "../src/services/recapLetter.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const artist = (id, name) => ({ id, name, images: [] });

// The recap 2026 of an account that ranks by listens, a little over 1234
// hours listened, 12% more than the 1100 of the recap year before
const recap = {
  rankedBy: "number",
  totals: {
    listens: 10_421,
    durationMs: 1234 * HOUR + 20 * MINUTE,
    songs: 2310,
    artists: 801,
    newSongs: 1203,
    newArtists: 344,
  },
  previous: {
    listens: 9120,
    durationMs: 1100 * HOUR,
    songs: 2004,
    artists: 702,
  },
  tops: {
    songs: [
      {
        id: "kilowatt",
        rank: 1,
        previousRank: 2,
        count: 98,
        duration_ms: 300 * MINUTE,
        track: { id: "kilowatt", name: "Kilowatt" },
      },
    ],
    artists: [
      {
        id: "aurora",
        rank: 1,
        previousRank: null,
        count: 412,
        duration_ms: 1300 * MINUTE,
        artist: artist("aurora", "Aurora Lane"),
      },
    ],
    albums: [
      {
        id: "night",
        rank: 1,
        previousRank: 1,
        count: 150,
        duration_ms: 500 * MINUTE,
        album: { id: "night", name: "Night Drive" },
      },
    ],
    genres: [
      {
        id: "dream pop",
        rank: 1,
        previousRank: 1,
        count: 900,
        duration_ms: 2000 * MINUTE,
      },
    ],
  },
  goldenHour: {
    hour: 18,
    listens: 901,
    durationMs: 2700 * MINUTE,
    share: 0.086,
  },
  longestStreak: { days: 74, start: "2026-01-05", end: "2026-03-19" },
  discoveries: {
    songs: [],
    artists: [
      {
        id: "velvet",
        listens: 120,
        firstListenedOn: "2026-02-01",
        artist: artist("velvet", "Velvet Static"),
      },
    ],
  },
  releases: [
    {
      id: "glass",
      released: "2026-04-10",
      delay: 0,
      listens: 80,
      durationMs: 240 * MINUTE,
      album: { id: "glass", name: "Glass Tides" },
      artist: artist("aurora", "Aurora Lane"),
    },
  ],
};

// The recap of an account that listened 45 minutes, to the songs of a single
// artist, for the first time that year
const short = {
  ...recap,
  totals: { ...recap.totals, durationMs: 45 * MINUTE, newArtists: 0 },
  previous: null,
  tops: {
    songs: [],
    artists: [{ ...recap.tops.artists[0], count: 3 }],
    albums: [],
  },
  goldenHour: null,
  longestStreak: { days: 1, start: "2026-01-05", end: "2026-01-05" },
  discoveries: { songs: [], artists: [] },
  releases: undefined,
};

describe("the letter of a recap", () => {
  afterEach(() => setLanguage("en", "en-US"));

  it("tells the year in a few sentences, the names and the numbers apart", () => {
    const letter = recapLetter(2026, recap);

    assert.deepEqual(letter.paragraphs[0][1], [
      { name: "Aurora Lane" },
      " was your top artist with ",
      { figure: "412 listens" },
      ", and ",
      { name: "Kilowatt" },
      " your top song.",
    ]);
    assert.equal(
      letterText(letter),
      [
        "Your 2026 in a few words",
        "You listened for 1,234 hours, 12% more than last recap. Aurora Lane was your top artist with 412 listens, and Kilowatt your top song. Your top album was Night Drive.",
        "Your golden hour was 18:00, with 9% of your listens. You discovered 344 artists, and Velvet Static stuck the most. Glass Tides was your top release of this recap year. Your longest streak lasted 74 days in a row, from 5 January to 19 March. Your top genre was dream pop.",
      ].join("\n\n"),
    );
  });

  it("tells it in French", () => {
    setLanguage("fr", "fr-FR");

    assert.equal(
      letterText(recapLetter(2026, recap)),
      [
        "Ton 2026 en quelques mots",
        "Tu as écouté 1\u202f234 heures de musique, 12\u202f% de plus que le bilan précédent. Aurora Lane a été ton artiste le plus écouté avec 412 écoutes, et Kilowatt ton titre le plus écouté. Ton album le plus écouté a été Night Drive.",
        "Ton heure de pointe était 18:00, avec 9\u202f% de tes écoutes. Tu as découvert 344 artistes, et Velvet Static est celui qui est le plus resté. Ta sortie la plus écoutée de cette année du bilan a été Glass Tides. Ta plus longue série a duré 74 jours d'affilée, du 5 janvier au 19 mars. Ton genre le plus écouté a été dream pop.",
      ].join("\n\n"),
    );
  });

  it("tells the time listened beside the recap before, as the recap ranks", () => {
    const told = (durationMs, rankedBy = "number") =>
      letterText(
        recapLetter(2026, {
          ...recap,
          rankedBy,
          totals: { ...recap.totals, durationMs },
        }),
      ).split("\n\n")[1];

    assert.match(
      told(1100 * HOUR + 5 * HOUR),
      /^[^.]*, about as much as last recap\./,
    );
    assert.match(told(990 * HOUR), /^[^.]*, 10% less than last recap\./);
    assert.match(
      told(1100 * HOUR, "duration"),
      /Aurora Lane was your top artist with 1,300 minutes,/,
    );
    assert.match(
      letterText(recapLetter(2026, { ...recap, rankedBy: "duration" })),
      /Your golden hour was 18:00, with 9% of your time listened\./,
    );
  });

  it("leaves out each sentence whose numbers are missing, and a paragraph left without one", () => {
    assert.equal(
      letterText(recapLetter(2026, short)),
      [
        "Your 2026 in a few words",
        "You listened for 45 minutes. Aurora Lane was your top artist with 3 listens.",
      ].join("\n\n"),
    );
    assert.equal(
      letterText(
        recapLetter(2026, {
          ...short,
          totals: { ...short.totals, newArtists: 2 },
        }),
      ).split("\n\n")[2],
      "You discovered 2 artists.",
    );
  });
});
