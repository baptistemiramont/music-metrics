import clsx from "clsx";
import { initialOf } from "../../services/user";
import s from "./index.module.css";

interface AvatarProps {
  name: string;
  // Its width and its height, in pixels
  size: number;
  className?: string;
}

// The picture of an account, the initial of its name: its picture on Spotify
// would cost a request on each visit, and would not show to a guest
export default function Avatar({ name, size, className }: AvatarProps) {
  return (
    <span
      className={clsx(s.root, className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.54) }}
      aria-hidden="true">
      {initialOf(name)}
    </span>
  );
}
