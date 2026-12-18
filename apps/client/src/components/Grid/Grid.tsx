import clsx from "clsx";
import { cloneElement, isValidElement, ReactElement, ReactNode } from "react";
import { HTMLProps } from "../../services/types";
import s from "./index.module.css";
import { useRowLink } from "./rowLink";

export interface ColumnDescription {
  unit: string;
  node: ReactNode;
  key: string;
}

interface GridRowWrapperProps extends HTMLProps<"div"> {
  columns: ColumnDescription[];
  header?: boolean;
  // The page of the item of the row, opened by a click anywhere on it
  to?: string;
}

export function GridRowWrapper({
  ref,
  columns,
  header,
  to,
  className,
  onClick,
  ...other
}: GridRowWrapperProps) {
  const link = useRowLink()(to, onClick);

  return (
    <div
      className={clsx(
        s.rowwrapper,
        header && s.header,
        link.className,
        className,
      )}
      onClick={link.onClick}
      {...other}
      ref={ref}
      style={{
        gridTemplateColumns: columns
          .filter((c) => c.node)
          .map((c) => c.unit)
          .join(" "),
      }}>
      {columns
        .filter((c) => isValidElement(c.node))
        .map((c) => cloneElement(c.node as ReactElement, { key: c.key }))}
    </div>
  );
}

type GridWrapperProps = HTMLProps<"div">;

export function GridWrapper(props: GridWrapperProps) {
  return <div className={s.wrapper} {...props} />;
}
