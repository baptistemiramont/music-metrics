import clsx from "clsx";
import React, { HTMLElementType, ReactNode } from "react";
import { HTMLTag, HTMLProps } from "../../services/types";
import s from "./index.module.css";

const sizes = {
  small: 13,
  normal: 16,
  big: 18,
  huge: 26,
  pagetitle: "var(--page-title-size)",
};

export type TextProps<T extends HTMLTag> = HTMLProps<T> & {
  className?: string;
  children: ReactNode;
  element?: T;
  onDark?: boolean;
  noStyle?: boolean;
  size: keyof typeof sizes;
  weight?: "bold";
  greyed?: boolean;
};

export default function Text<T extends HTMLElementType = "span">({
  className,
  children,
  element,
  onDark,
  noStyle,
  size,
  weight,
  greyed,
  ...other
}: TextProps<T>) {
  return React.createElement(
    element ?? "span",
    {
      style: {
        fontSize: sizes[size],
        fontWeight: weight && 600,
        color: greyed ? "var(--text-grey)" : undefined,
      },
      className: clsx(
        noStyle ? undefined : onDark ? s.onDark : s.root,
        className,
      ),
      ...other,
    },
    children,
  );
}
