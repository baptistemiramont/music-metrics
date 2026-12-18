import { ReactNode } from "react";
import Text from "../Text";
import FiltersReset from "./FiltersReset";
import GenreFilter from "./GenreFilter";
import ListSearch from "./ListSearch";
import s from "./index.module.css";

// The search and the genre of a list, as its order gives them.
interface Narrowing {
  search: string;
  searched: string;
  onSearch: (search: string) => void;
  genre: string;
  onGenre: (genre: string) => void;
  onReset: () => void;
}

interface ListFiltersProps {
  listOrder: Narrowing;
  // What the search field searches, for the ones who do not see it
  label: string;
  // The period of the list, whose genres the menu offers
  interval: { start: Date; end: Date };
  // The other controls of the list, after the fields
  children?: ReactNode;
}

// The fields that narrow a list, a search and a genre, with the button that
// resets them, beside the title of its card. On a phone they take a line of
// their own under the title, and the other controls of the list the next.
export default function ListFilters({
  listOrder,
  label,
  interval,
  children,
}: ListFiltersProps) {
  return (
    <div className={s.root}>
      <div className={s.fields}>
        <ListSearch
          search={listOrder.search}
          onSearch={listOrder.onSearch}
          label={label}
        />
        <GenreFilter
          genre={listOrder.genre}
          onGenre={listOrder.onGenre}
          interval={interval}
        />
        {(listOrder.searched.trim() || listOrder.genre) && (
          <FiltersReset onReset={listOrder.onReset} />
        )}
      </div>
      {children}
    </div>
  );
}

interface NoMatchProps {
  // The search the list shows and its genre
  listOrder: { searched: string; genre: string };
}

// What a list searched or narrowed to a genre shows when nothing in it
// matches, and a list that is neither nothing.
export function NoMatch({ listOrder: { searched, genre } }: NoMatchProps) {
  const search = searched.trim();
  if (!search && !genre) {
    return null;
  }
  return (
    <Text element="div" size="normal" greyed className={s.nomatch}>
      {search ? `Nothing matches "${search}"` : "Nothing"}
      {genre && ` in ${genre}`}
    </Text>
  );
}
