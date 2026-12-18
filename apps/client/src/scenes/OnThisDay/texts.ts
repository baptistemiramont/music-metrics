import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  subtitle: (day: string) =>
    `What you listened to the most on ${day}, in each earlier year`,
  title: (day: string) => `${day} over the years`,
  empty: (day: string) => `Nothing listened to on ${day} in earlier years`,
  // Before the date of that year
  yearsAgo: (years: number) => `${plural(years, "year")} ago, `,
  // The listening of the whole day, by listens or by time
  ofDay: (listened: string) => `of ${listened} that day`,
  openDay: (date: string) => `Top songs of ${date}`,
};

const fr: typeof en = {
  subtitle: (day) =>
    `Ce que tu as le plus écouté un ${day}, chaque année passée`,
  title: (day) => `Le ${day} au fil des années`,
  empty: (day) => `Rien d'écouté un ${day} les années passées`,
  yearsAgo: (years) => `Il y a ${plural(years, "an")}, `,
  ofDay: (listened) => `sur ${listened} ce jour-là`,
  openDay: (date) => `Top titres du ${date}`,
};

export const texts = translated(en, fr);
