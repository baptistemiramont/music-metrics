import { ArrowDownward, ArrowUpward } from "@mui/icons-material";
import clsx from "clsx";
import { ReactNode } from "react";
import { Sorting } from "../../services/listOrder";
import s from "./index.module.css";

interface SortableColumnProps<S extends string> {
  column: S;
  sorting: Sorting<S>;
  onSort: (column: S) => void;
  children: ReactNode;
  className?: string;
}

// The title of a column that sorts its list when clicked, with an arrow the
// way it sorts it.
export default function SortableColumn<S extends string>({
  column,
  sorting,
  onSort,
  children,
  className,
}: SortableColumnProps<S>) {
  const sorted = sorting.sort === column;
  const Arrow = sorting.order === "asc" ? ArrowUpward : ArrowDownward;

  return (
    <button
      type="button"
      className={clsx("no-button", s.root, sorted && s.sorted, className)}
      onClick={() => onSort(column)}>
      <span className={s.label}>
        {children}
        {sorted && <Arrow fontSize="inherit" />}
      </span>
    </button>
  );
}
