import clsx from "clsx";
import Text from "../../components/Text";
import { LEVELS } from "../../services/calendar";
import { texts } from "./texts";
import s from "./index.module.css";

// The shades of the calendar, from no listening to the most
export function LevelsLegend() {
  const t = texts().calendar;
  return (
    <div className={s.legend}>
      <Text size="small" greyed>
        {t.less}
      </Text>
      {Array.from({ length: LEVELS + 1 }, (_, level) => (
        <span key={level} className={s.cell} data-level={level} />
      ))}
      <Text size="small" greyed>
        {t.more}
      </Text>
    </div>
  );
}

// A series of a chart, by its colour
interface Swatch {
  key: string;
  name: string;
  color: string;
}

interface SeriesLegendProps {
  series: Swatch[];
  className?: string;
}

// The colour of each series of a chart, named
export function SeriesLegend({ series, className }: SeriesLegendProps) {
  return (
    <ul className={clsx(s.chartLegend, className)}>
      {series.map(({ key, name, color }) => (
        <li key={key}>
          <span className={s.swatch} style={{ backgroundColor: color }} />
          {name}
        </li>
      ))}
    </ul>
  );
}
