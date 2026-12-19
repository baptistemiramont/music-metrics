import { currentLanguage, currentLocale, translated } from "./language.ts";

// The formats of the locale in use, made once for each
const formats = new Map<
  string,
  {
    full: Intl.NumberFormat;
    compact: Intl.NumberFormat;
    plurals: Intl.PluralRules;
  }
>();
const formatsOf = (locale: string) => {
  let found = formats.get(locale);
  if (!found) {
    found = {
      full: new Intl.NumberFormat(locale),
      compact: new Intl.NumberFormat(locale, {
        notation: "compact",
        maximumFractionDigits: 2,
      }),
      plurals: new Intl.PluralRules(locale),
    };
    formats.set(locale, found);
  }
  return found;
};

// In the locale of the language of the interface: 4,561 or 4 561
export const formatNumber = (value: number) =>
  formatsOf(currentLocale()).full.format(value);

// A count with its noun, in the grammar of the language: 1 listen,
// 2 listens, and 0 écoute in French. other: the plural, when it is not the
// noun with an s.
export const plural = (count: number, one: string, other = `${one}s`) =>
  `${formatNumber(count)} ${formatsOf(currentLocale()).plurals.select(count) === "one" ? one : other}`;

// 14.5%, or 14,5 % in French, value being the percentage itself
export const formatPercent = (value: number) =>
  `${formatNumber(value)}${currentLanguage() === "fr" ? "\u202f" : ""}%`;

// How much more there is now than before, in whole percents, the fraction
// dropped: -100 when nothing is left, 100 when there was nothing before
export const getPercentMore = (old: number, now: number) => {
  if (old === now) return 0;
  if (old === 0) {
    return 100;
  }
  if (now === 0) {
    return -100;
  }
  if (now > old) {
    return Math.floor((now / old - 1) * 100);
  }
  return Math.floor((1 - now / old) * 100) * -1;
};

// For the axes of the charts: 6000 is written 6k
export const formatCompactNumber = (value: number) =>
  formatsOf(currentLocale()).compact.format(value).replace("K", "k");

const texts = translated(
  {
    times: (count: number) => `${formatNumber(count)} times`,
    fromAlbum: (count: number) => `${formatNumber(count)} from this album`,
  },
  {
    times: (count: number) => `${formatNumber(count)} fois`,
    fromAlbum: (count: number) => `${formatNumber(count)} depuis cet album`,
  },
);

// The listens of a song on the page of its album: all of them, wherever they
// were played from, then those played from the album when they differ. Apart,
// for a narrow screen to show the second under the first.
export const formatListensOnAlbum = (count: number, fromAlbum: number) => [
  texts().times(count),
  ...(count === fromAlbum ? [] : [texts().fromAlbum(fromAlbum)]),
];
