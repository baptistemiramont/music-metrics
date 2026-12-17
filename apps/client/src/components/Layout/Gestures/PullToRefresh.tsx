import { CSSProperties, useState } from "react";
import clsx from "clsx";
import { Refresh } from "@mui/icons-material";
import {
  Glide,
  isPull,
  PULL_MAX,
  pullDescent,
  pullProgress,
} from "../../../services/gestures";
import GestureSign from "./GestureSign";
import { ancestors, useGlide } from "./useGlide";
import s from "./index.module.css";

// Whether the page is at its top, and what scrolls around the target too.
function atTop(target: EventTarget | null) {
  return (
    window.scrollY <= 0 &&
    ancestors(target).every((element) => element.scrollTop <= 0)
  );
}

// The refresh pulled from the top of the page, in the installed app, where
// the browser has none of its own. It loads the page again, as the periods
// end at the moment the page was loaded: asking the stats again would miss
// the listens since.
export default function PullToRefresh() {
  const [pull, setPull] = useState<Glide | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useGlide({
    active: !refreshing,
    begin: (_start, target) => atTop(target),
    follow: setPull,
    end: (glide) => {
      setPull(null);
      if (isPull(glide)) {
        setRefreshing(true);
        window.location.reload();
      }
    },
    cancel: () => setPull(null),
  });

  const progress = refreshing ? 1 : pull ? pullProgress(pull) : 0;
  const descent = refreshing ? PULL_MAX : pull ? pullDescent(pull) : 0;

  if (progress === 0) {
    return null;
  }

  return (
    <GestureSign
      className={s.pull}
      progress={progress}
      style={{ "--descent": `${descent}px` } as CSSProperties}>
      <Refresh
        fontSize="small"
        className={clsx(s.arrow, refreshing && s.spinning)}
      />
    </GestureSign>
  );
}
