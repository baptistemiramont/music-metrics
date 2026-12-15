import clsx from "clsx";
import s from "./index.module.css";

interface SeriesValueProps {
  color: string;
  name: string | undefined;
  value: string;
}

// One line of the tooltip of a chart with several series. The text keeps the
// color of the text, the swatch says which series it is.
export default function SeriesValue({ color, name, value }: SeriesValueProps) {
  return (
    <div className={s.series}>
      <span className={s.swatch} style={{ backgroundColor: color }} />
      {name}
      <span className={clsx("number", s.seriesvalue)}>{value}</span>
    </div>
  );
}
