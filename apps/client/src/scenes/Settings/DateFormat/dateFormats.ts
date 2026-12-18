import { currentLanguage } from "../../../services/language";

// The locales the dates can be written in
const CODES = [
  "af",
  "sq",
  "am",
  "ar",
  "an",
  "hy",
  "ast",
  "az",
  "eu",
  "be",
  "bn",
  "bs",
  "br",
  "bg",
  "ca",
  "ckb",
  "zh",
  "zh-HK",
  "zh-CN",
  "zh-TW",
  "co",
  "hr",
  "cs",
  "da",
  "nl",
  "en",
  "en-AU",
  "en-CA",
  "en-IN",
  "en-NZ",
  "en-ZA",
  "en-GB",
  "en-US",
  "eo",
  "et",
  "fo",
  "fil",
  "fi",
  "fr",
  "fr-CA",
  "fr-FR",
  "fr-CH",
  "gl",
  "ka",
  "de",
  "de-AT",
  "de-DE",
  "de-LI",
  "de-CH",
  "el",
  "gn",
  "gu",
  "ha",
  "haw",
  "he",
  "hi",
  "hu",
  "is",
  "id",
  "ia",
  "ga",
  "it",
  "it-IT",
  "it-CH",
  "ja",
  "kn",
  "kk",
  "km",
  "ko",
  "ku",
  "ky",
  "lo",
  "la",
  "lv",
  "ln",
  "lt",
  "mk",
  "ms",
  "ml",
  "mt",
  "mr",
  "mn",
  "ne",
  "no",
  "nb",
  "nn",
  "oc",
  "or",
  "om",
  "ps",
  "fa",
  "pl",
  "pt",
  "pt-BR",
  "pt-PT",
  "pa",
  "qu",
  "ro",
  "mo",
  "rm",
  "ru",
  "gd",
  "sr",
  "sh",
  "sn",
  "sd",
  "si",
  "sk",
  "sl",
  "so",
  "st",
  "es",
  "es-AR",
  "es-419",
  "es-MX",
  "es-ES",
  "es-US",
  "su",
  "sw",
  "sv",
  "tg",
  "ta",
  "tt",
  "te",
  "th",
  "ti",
  "to",
  "tr",
  "tk",
  "tw",
  "uk",
  "ur",
  "ug",
  "uz",
  "vi",
  "wa",
  "cy",
  "fy",
  "xh",
  "yi",
  "yo",
  "zu",
];

const OPTIONS = { type: "language", languageDisplay: "standard" } as const;

// "mo", the old code of Moldavian, reads as Romanian: named as the Romanian
// of Moldova, which it was in the list
const NAMED_AS: Record<string, string> = { mo: "ro-MD" };

// The locales named once for each language of the interface
const named = new Map<string, Array<{ code: string; name: string }>>();

// Each locale named in the language of the interface, then in itself when
// the browser knows how to and it differs: "Albanian - shqip", in the order
// of the names
export const dateFormats = () => {
  const language = currentLanguage();
  let found = named.get(language);
  if (!found) {
    const inInterface = new Intl.DisplayNames([language], OPTIONS);
    found = CODES.map((code) => {
      const locale = NAMED_AS[code] ?? code;
      const name = inInterface.of(locale) ?? code;
      const shown = name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
      const own =
        Intl.DisplayNames.supportedLocalesOf([locale]).length > 0
          ? new Intl.DisplayNames([locale], OPTIONS).of(locale)
          : undefined;
      return {
        code,
        name:
          own && own.toLowerCase() !== name.toLowerCase()
            ? `${shown} - ${own}`
            : shown,
      };
    });
    found.sort((a, b) => a.name.localeCompare(b.name, language));
    named.set(language, found);
  }
  return found;
};
