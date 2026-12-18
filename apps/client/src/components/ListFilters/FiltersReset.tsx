import { FilterAltOff } from "@mui/icons-material";
import clsx from "clsx";
import s from "./index.module.css";

interface FiltersResetProps {
  onReset: () => void;
}

// The button that takes a list back to all its items, unsearched and in all
// genres.
export default function FiltersReset({ onReset }: FiltersResetProps) {
  return (
    <button
      type="button"
      className={clsx(s.field, s.reset)}
      aria-label="Reset the filters"
      title="Reset the filters"
      onClick={onReset}>
      <FilterAltOff fontSize="small" />
    </button>
  );
}
