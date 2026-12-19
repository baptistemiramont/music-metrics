// The language of the interface, English or French, and the locale its dates
// and numbers are written in. No import here: the tests load this file as it
// is, and so the files that import it with its extension.

export const LANGUAGES = ["en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

// The language chosen in the settings, or "follow" for the browser's
export type LanguageSetting = "follow" | Language;

// The locale of each language when the browser has none for it
const OWN_LOCALES: Record<Language, string> = { en: "en-US", fr: "fr-FR" };

const isLanguage = (code: string): code is Language =>
  (LANGUAGES as readonly string[]).includes(code);

// The language of a locale among those the app speaks, fr for fr-CA, none for
// de-DE nor for frr, North Frisian
export const languageOf = (locale: string) => {
  const code = (locale.split("-")[0] ?? "").toLowerCase();
  return isLanguage(code) ? code : undefined;
};

// The language chosen, or the first of the browser's languages the app
// speaks, English when it speaks none of them
export const resolveLanguage = (
  setting: LanguageSetting | undefined,
  browser: readonly string[],
): Language => {
  if (setting && setting !== "follow") {
    return setting;
  }
  return browser.map(languageOf).find((language) => language) ?? "en";
};

// The first locale of the browser in the language, en-GB or fr-CA, or the
// language's own
export const localeOf = (language: Language, browser: readonly string[]) =>
  browser.find(
    (locale) => locale.includes("-") && languageOf(locale) === language,
  ) ?? OWN_LOCALES[language];

// The languages of the browser, none outside of one
export const browserLanguages = (): readonly string[] =>
  typeof navigator === "undefined" ? [] : navigator.languages;

let current: { language: Language; locale: string } = {
  language: "en",
  locale: OWN_LOCALES.en,
};

export const setLanguage = (language: Language, locale: string) => {
  current = { language, locale };
};

// Sets the language the setting gives, for the texts, the dates and the
// numbers, and for the page itself
export const applyLanguage = (setting: LanguageSetting | undefined) => {
  const language = resolveLanguage(setting, browserLanguages());
  setLanguage(language, localeOf(language, browserLanguages()));
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
};

// Before an account tells otherwise, the browser's
applyLanguage("follow");

export const currentLanguage = () => current.language;
export const currentLocale = () => current.locale;

// The texts of a language, the one set unless told, among the English ones
// and the French ones, which must hold the same texts
export const translated =
  <Texts>(en: Texts, fr: NoInfer<Texts>) =>
  (language: Language = current.language): Texts =>
    language === "fr" ? fr : en;
