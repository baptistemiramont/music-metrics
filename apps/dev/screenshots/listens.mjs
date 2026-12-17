// The invented listens of the screenshots of the readme: 2 years up to now,
// a few eras and deep dives among them, the same on every run of the same day

const MONTHS = 24;
const PER_DAY = 34;
// A year listens this much as the next one
const GROWTH = 0.87;
// January to December, more music in summer and before the holidays
const SEASONS = [1.15, 0.9, 0.65, 0.8, 1, 1.15, 1.3, 1.1, 0.75, 0.95, 1.25, 1];
// Midnight to 23:00, little at night and most in the evening
const HOURS = [
  4.7, 2.1, 1.3, 0.3, 0.1, 0, 0, 0.3, 1.4, 5.1, 7.4, 6.4, 5.4, 4.8, 4.3, 4.2,
  5.9, 6.2, 5.6, 7.2, 7.6, 7, 5.7, 6.1,
];
// How much each artist is played when none leads
const ARTISTS = {
  "Velvet Cartography": 14,
  "Kilowatt Garden": 10,
  "Ostrich Parade": 9,
  "Sable Quartet": 8,
  "The Tuesday Committee": 7,
  "Pixel Monsoon": 7,
  "Delphine Okoro": 7,
  "Harbor Static": 6,
  "Juniper Hale": 5,
  "Moth Engine": 5,
  "Copper Lanes": 4,
  "Second Floor Orbit": 3,
};
// The artist each era is about, and its first and last months, counted back
// from the current one
const ERAS = [
  ["Sable Quartet", -22, -20],
  ["Delphine Okoro", -17, -15],
  ["Ostrich Parade", -14, -12],
  ["Velvet Cartography", -11, -8],
  ["Kilowatt Garden", -6, -4],
  ["Velvet Cartography", -3, -1],
];
const ERA_BOOST = 22;
// The artist of each deep dive, its first and last days, counted back from
// today, and how much more it is played then
const DEEP_DIVES = [
  ["Juniper Hale", -250, -239, 30],
  ["Velvet Cartography", -160, -151, 35],
  ["Pixel Monsoon", -75, -68, 30],
];

const DAY_MS = 24 * 60 * 60 * 1000;

// A generator of numbers between 0 and 1, the same for the same seed
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(entries, random) {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let left = random() * total;
  for (const [value, weight] of entries) {
    left -= weight;
    if (left < 0) {
      return value;
    }
  }
  return entries[entries.length - 1][0];
}

// The year, month, day and time of a moment, as strings, on the clock of the
// format
function partsOf(format, moment) {
  return Object.fromEntries(
    format.formatToParts(moment).map(({ type, value }) => [type, value]),
  );
}

// The time of a date and hour on the clock of the timezone
function onTheClock(format, day, hour, minute, second) {
  const wanted = day + ((hour * 60 + minute) * 60 + second) * 1000;
  const parts = partsOf(format, wanted);
  const shown = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return new Date(wanted - (shown - wanted));
}

// The listens of the owner, as the database stores them, oldest first
export function inventListens({ owner, songs, now, timezone }) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const today = partsOf(format, now);
  const [year, month] = [Number(today.year), Number(today.month) - 1];
  const todayAt = Date.UTC(year, month, Number(today.day));
  const random = seeded(todayAt / DAY_MS);
  const hours = HOURS.map((weight, hour) => [hour, weight]);
  const songsOf = Object.fromEntries(
    Object.keys(ARTISTS).map((artist) => [
      artist,
      songs
        .filter((song) => song.artist === artist)
        .map((song) => [song.track, song.weight]),
    ]),
  );

  const listens = [];
  for (
    let day = Date.UTC(year, month - MONTHS + 1, 1);
    day <= todayAt;
    day += DAY_MS
  ) {
    const date = new Date(day);
    const monthsBack =
      (date.getUTCFullYear() - year) * 12 + date.getUTCMonth() - month;
    const daysBack = (day - todayAt) / DAY_MS;
    const weights = { ...ARTISTS };
    for (const [artist, from, to] of ERAS) {
      if (monthsBack >= from && monthsBack <= to) {
        weights[artist] += ERA_BOOST;
      }
    }
    for (const [artist, from, to, boost] of DEEP_DIVES) {
      if (daysBack >= from && daysBack <= to) {
        weights[artist] += boost;
      }
    }
    const artists = Object.entries(weights);
    const weekend = [0, 6].includes(date.getUTCDay()) ? 1.2 : 1;
    const count = Math.round(
      PER_DAY *
        SEASONS[date.getUTCMonth()] *
        GROWTH ** (-monthsBack / 12) *
        weekend *
        (0.7 + 0.6 * random()),
    );

    const ofTheDay = [];
    for (let i = 0; i < count; i += 1) {
      const playedAt = onTheClock(
        format,
        day,
        pick(hours, random),
        Math.floor(random() * 60),
        Math.floor(random() * 60),
      );
      if (playedAt <= now) {
        const track = pick(songsOf[pick(artists, random)], random);
        ofTheDay.push({
          owner,
          id: track.id,
          albumId: track.album,
          primaryArtistId: track.artists[0],
          artistIds: track.artists,
          durationMs: track.duration_ms,
          played_at: playedAt,
        });
      }
    }
    listens.push(...ofTheDay.sort((a, b) => a.played_at - b.played_at));
  }
  return listens;
}
