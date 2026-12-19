import clsx from "clsx";
import Text from "../../components/Text";
import { LastingDiscoveries } from "../../services/apis/discoveries";
import { texts } from "./texts";
import s from "./index.module.css";

interface LastingShareProps {
  discoveries: Pick<LastingDiscoveries, "count" | "faded" | "tooSoon">;
}

// The discoveries that lasted, faded or are too soon to tell, as the parts of
// a bar, with their numbers under it, nothing when there is none
export default function LastingShare({
  discoveries: { count: lasted, faded, tooSoon },
}: LastingShareProps) {
  const t = texts().lasting;
  const parts = [
    { key: "lasted", count: lasted, label: t.lasted(lasted), part: s.lasted },
    { key: "faded", count: faded, label: t.faded(faded), part: s.faded },
    {
      key: "tooSoon",
      count: tooSoon,
      label: t.tooSoon(tooSoon),
      part: s.tooSoon,
    },
  ].filter(({ count }) => count > 0);

  if (parts.length === 0) {
    return null;
  }
  return (
    <div className={s.lastingShare}>
      <div
        className={s.bar}
        role="img"
        aria-label={parts.map(({ label }) => label).join(", ")}>
        {parts.map(({ key, count, part }) => (
          <div key={key} className={part} style={{ flexGrow: count }} />
        ))}
      </div>
      <ul className={s.legend}>
        {parts.map(({ key, label, part }) => (
          <li key={key}>
            <span className={clsx(s.swatch, part)} />
            <Text size="small" greyed>
              {label}
            </Text>
          </li>
        ))}
      </ul>
    </div>
  );
}
