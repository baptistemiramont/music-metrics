import { Close, Search } from "@mui/icons-material";
import Text from "../Text";
import s from "./index.module.css";

interface ListSearchProps {
  search: string;
  onSearch: (search: string) => void;
  // What the field searches, for the ones who do not see it
  label: string;
}

// The field that narrows a list to the items it searches for.
export default function ListSearch({
  search,
  onSearch,
  label,
}: ListSearchProps) {
  return (
    <label className={s.root}>
      <Search fontSize="small" />
      <input
        className={s.input}
        type="text"
        enterKeyHint="search"
        maxLength={64}
        value={search}
        placeholder="Search"
        aria-label={label}
        onChange={(event) => onSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onSearch("");
          }
        }}
      />
      {search && (
        <button
          type="button"
          className={`no-button ${s.clear}`}
          aria-label="Clear the search"
          onClick={() => onSearch("")}>
          <Close fontSize="small" />
        </button>
      )}
    </label>
  );
}

interface NoMatchProps {
  search: string;
}

// What a list searched shows when nothing in it matches.
export function NoMatch({ search }: NoMatchProps) {
  return (
    <Text element="div" size="normal" greyed className={s.nomatch}>
      Nothing matches "{search.trim()}"
    </Text>
  );
}
