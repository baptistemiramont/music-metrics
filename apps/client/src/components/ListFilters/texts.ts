import { translated } from "../../services/language";
import { plural } from "../../services/numbers";

const en = {
  reset: "Reset the filters",
  genre: "Narrow to a genre",
  allGenres: "All genres",
  month: "Narrow to a month",
  allMonths: "All months",
  // A month in the menu, under its year
  monthListens: (month: string, plays: number) =>
    `${month}, ${plural(plays, "listen")}`,
  clearSearch: "Clear the search",
  // What a list searched or narrowed to a genre says when nothing matches
  noMatch: (search: string, genre: string) =>
    `${search ? `Nothing matches "${search}"` : "Nothing"}${genre ? ` in ${genre}` : ""}`,
};

const fr: typeof en = {
  reset: "Réinitialiser les filtres",
  genre: "Filtrer par genre",
  allGenres: "Tous les genres",
  month: "Filtrer par mois",
  allMonths: "Tous les mois",
  monthListens: (month, plays) => `${month}, ${plural(plays, "écoute")}`,
  clearSearch: "Effacer la recherche",
  noMatch: (search, genre) => {
    const inGenre = genre ? ` dans le genre ${genre}` : "";
    return search
      ? `Rien ne correspond à « ${search} »${inGenre}`
      : `Aucun résultat${inGenre}`;
  },
};

export const texts = translated(en, fr);
