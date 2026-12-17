import { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import s from "./index.module.css";

interface GestureSignProps {
  className?: string;
  // How far the gesture went, from 0 to 1, enough to act at 1
  progress: number;
  style: CSSProperties;
  children: ReactNode;
}

// A small square that comes out with the finger, filled once the gesture is
// enough to act.
export default function GestureSign({
  className,
  progress,
  style,
  children,
}: GestureSignProps) {
  return (
    <div
      aria-hidden="true"
      className={clsx(s.sign, className, progress >= 1 && s.armed)}
      style={{ "--progress": progress, ...style } as CSSProperties}>
      {children}
    </div>
  );
}
