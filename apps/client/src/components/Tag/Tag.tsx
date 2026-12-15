import { ReactNode } from "react";

import s from "./index.module.css";

interface TagProps {
  // What the tag means, shown on hover.
  title: string;
  children: ReactNode;
}

export default function Tag({ title, children }: TagProps) {
  return (
    <span className={s.root} title={title}>
      {children}
    </span>
  );
}
