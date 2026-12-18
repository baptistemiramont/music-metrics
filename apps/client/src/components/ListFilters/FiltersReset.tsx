import { FilterAltOff } from "@mui/icons-material";
import clsx from "clsx";
import s from "./index.module.css";
import { texts } from "./texts";

interface FiltersResetProps {
  onReset: () => void;
}

// The button that takes a list back to all its items, unsearched and in all
// genres.
export default function FiltersReset({ onReset }: FiltersResetProps) {
  const t = texts();
  return (
    <button
      type="button"
      className={clsx(s.field, s.reset)}
      aria-label={t.reset}
      title={t.reset}
      onClick={onReset}>
      <FilterAltOff fontSize="small" />
    </button>
  );
}
