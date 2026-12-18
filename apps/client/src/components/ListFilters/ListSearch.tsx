import { Close, Search } from "@mui/icons-material";
import clsx from "clsx";
import { sharedTexts } from "../../services/sharedTexts";
import s from "./index.module.css";
import { texts } from "./texts";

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
    <label className={clsx(s.field, s.search)}>
      <Search fontSize="small" />
      <input
        className={s.input}
        type="text"
        enterKeyHint="search"
        maxLength={64}
        value={search}
        placeholder={sharedTexts().search}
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
          aria-label={texts().clearSearch}
          onClick={() => onSearch("")}>
          <Close fontSize="small" />
        </button>
      )}
    </label>
  );
}
