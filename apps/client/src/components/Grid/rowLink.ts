import { MouseEvent } from "react";
import { useNavigate } from "../../services/hooks/useNavigate";
import s from "./index.module.css";

type RowClick = (event: MouseEvent<HTMLDivElement>) => void;

// Whether a click on a row opens its page: not on a link or a control of the
// row, nor in the menus they open, nor with a key held to select, nor while
// text is being selected.
function opensPage(event: MouseEvent<HTMLDivElement>) {
  const target = event.target as Element;
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    event.currentTarget.contains(target) &&
    !target.closest("a, button, input, select, label, [role=button]") &&
    (window.getSelection()?.isCollapsed ?? true)
  );
}

// What makes a row of a list open the page of its item by a click anywhere on
// it, after the click the row had of its own. A row whose item has no page
// keeps only its own click.
export function useRowLink() {
  const navigate = useNavigate();

  return (to: string | undefined, onClick?: RowClick) => {
    if (!to) {
      return { onClick };
    }
    const open: RowClick = (event) => {
      onClick?.(event);
      if (opensPage(event)) {
        navigate(to);
      }
    };
    return { className: s.link, onClick: open };
  };
}
