import { Skeleton, Tooltip } from "@mui/material";
import clsx from "clsx";
import { Link } from "react-router-dom";
import { api } from "../../../services/apis/api";
import { useAPI, useIsGuest } from "../../../services/hooks/hooks";
import { formatNumber } from "../../../services/numbers";
import { streakTier } from "../../../services/streak";
import { texts } from "../texts";
import Flame from "./Flame";
import s from "./index.module.css";

interface StreakProps {
  /** On a line of its own, under the title */
  tiny?: boolean;
}

// The current streak, whatever the period, under the flame of its tier: grey
// until today has a listen. It opens the habits, and shows nothing without a
// streak.
export default function Streak({ tiny }: StreakProps) {
  const streak = useAPI(api.getCurrentStreak);
  const isGuest = useIsGuest();

  // As high as the streak to come, for the page not to move
  if (!streak) {
    return (
      <Skeleton
        className={clsx(s.root, tiny && s.tiny)}
        width={64}
        height={tiny ? 26 : 40}
      />
    );
  }
  if (streak.days === 0) {
    return null;
  }

  const { days, listenedToday } = streak;
  const { tier, next } = streakTier(days);
  const t = texts().streak;
  const label = [
    t.inARow(days),
    !listenedToday && !isGuest && t.listenToday,
    next !== null && t.nextFlame(next),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tooltip title={label}>
      <Link
        to="/habits"
        aria-label={label}
        className={clsx(s.root, tiny && s.tiny, "fade")}>
        <Flame tier={tier} lit={listenedToday} />
        <strong className={s.days}>{formatNumber(days)}</strong>
      </Link>
    </Tooltip>
  );
}
