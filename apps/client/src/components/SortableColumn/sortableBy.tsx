import { Sorting } from "../../services/listOrder";
import SortableColumn from "./SortableColumn";

// The titles of the columns of a list sorted this way, each sorting the list
// when clicked.
export function sortableBy<S extends string>(
  sorting: Sorting<S>,
  onSort: (column: S) => void,
) {
  return (column: S, title: string, className?: string) => (
    <SortableColumn
      column={column}
      sorting={sorting}
      onSort={onSort}
      className={className}>
      {title}
    </SortableColumn>
  );
}
