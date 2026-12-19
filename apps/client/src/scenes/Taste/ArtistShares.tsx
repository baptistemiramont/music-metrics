import { Skeleton } from "@mui/material";
import clsx from "clsx";
import {
  CSSProperties,
  MouseEvent,
  PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import Tooltip from "../../components/Tooltip";
import SeriesValue from "../../components/Tooltip/SeriesValue";
import {
  ArtistShares as Shares,
  SharesOfStep,
} from "../../services/apis/taste";
import {
  listeningOf,
  OTHERS,
  OTHERS_COLOR,
  sharesData,
  sharesSeries,
  stepLabel,
} from "../../services/artistShares";
import { formatPercent } from "../../services/numbers";
import { Measure } from "../../services/timeline";
import { texts } from "./texts";
import s from "./index.module.css";

// The artists of a step
const TOP = 5;

interface ArtistSharesProps {
  // Null while they load
  shares: Shares | null;
  measure: Measure;
}

// The main artists the most listened to of each step of the period, a column
// of names each, under a graph of the share of the step that goes to each of
// them. Hovering an artist follows it from a step to the other.
export default function ArtistShares({ shares, measure }: ArtistSharesProps) {
  const t = texts().artistShares;
  const [hovered, setHovered] = useState<string>();
  // The scrolling cuts off what passes its edge: on the right half the
  // tooltip goes left of the pointer
  const [tooltipLeft, setTooltipLeft] = useState(false);
  // Whether the chip being touched was followed before the touch: a tap fires
  // fake mouse and focus events that follow it before the click arrives
  const followedAtTouch = useRef<boolean | undefined>(undefined);

  const steps = shares?.steps ?? [];
  const series = useMemo(
    () => sharesSeries(shares?.steps ?? [], measure),
    [shares, measure],
  );
  const data = sharesData(steps, series, measure);
  // The artists, then the others on top
  const bands = [
    ...series,
    { id: OTHERS, name: t.others, color: OTHERS_COLOR },
  ];
  const colorOf = new Map(bands.map(({ id, color }) => [id, color]));
  const nameOf = new Map(bands.map(({ id, name }) => [id, name]));

  const card = (content: React.ReactNode) => (
    <TitleCard title={t.title} info={t.info(measure)}>
      {content}
    </TitleCard>
  );
  if (shares === null) {
    return card(<Skeleton variant="rounded" height={320} />);
  }
  if (shares.step === null || steps.length === 0) {
    return card(
      <Text size="normal" greyed>
        {shares.step === null ? t.tooShort : t.empty}
      </Text>,
    );
  }

  const { step: unit } = shares;
  const label = ({ start }: SharesOfStep) => stepLabel(unit, start);
  const dimmed = (id: string) => hovered !== undefined && hovered !== id;
  const hover = (id: string) => ({
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(undefined),
    onFocus: () => setHovered(id),
    onBlur: () => setHovered(undefined),
    onPointerDown: (event: PointerEvent) => {
      followedAtTouch.current =
        event.pointerType === "touch" ? hovered === id : undefined;
    },
    // A touch that turns into a scroll never clicks
    onPointerCancel: () => {
      followedAtTouch.current = undefined;
    },
    // On touch screens the first tap follows the artist, the second opens it.
    // The record is used once, so a later Enter key press still opens it.
    onClick: (event: MouseEvent) => {
      const followed = followedAtTouch.current;
      followedAtTouch.current = undefined;
      if (followed === false) {
        event.preventDefault();
        setHovered(id);
      }
    },
  });
  // The hovered band of a step: its rank there and its share
  const valueOf = (step: SharesOfStep, id: string, share: number) => {
    const percent = formatPercent(Math.round(share));
    if (id === OTHERS) {
      return percent;
    }
    const rank = step.artists.findIndex((artist) => artist.id === id);
    return rank < 0 ? t.outOfTop(TOP) : t.ranked(rank + 1, percent);
  };

  return card(
    <div
      className={s.sharesScroll}
      onMouseMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setTooltipLeft(event.clientX > box.left + box.width / 2);
      }}>
      <div
        className={s.sharesTrack}
        style={{ "--columns": steps.length } as CSSProperties}>
        {/* One step has nothing to draw over time, its column still shows */}
        {steps.length > 1 && (
          <div className={s.sharesGraph}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                onMouseLeave={() => setHovered(undefined)}>
                {/* Each step's point sits over the middle of its column */}
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={[-0.5, steps.length - 0.5]}
                  hide
                />
                <YAxis domain={[0, 100]} hide />
                <RTooltip
                  wrapperStyle={{ zIndex: 10 }}
                  cursor={false}
                  reverseDirection={{ x: tooltipLeft }}
                  content={(props) =>
                    hovered ? (
                      <Tooltip<typeof data>
                        {...props}
                        payload={props.payload?.filter(
                          (item) => item.dataKey === hovered,
                        )}
                        title={(_, row) => label(steps[row.x!]!)}
                        value={(row) => (
                          <SeriesValue
                            color={colorOf.get(hovered)!}
                            name={nameOf.get(hovered)}
                            value={valueOf(
                              steps[row.x!]!,
                              hovered,
                              row[hovered]!,
                            )}
                          />
                        )}
                      />
                    ) : null
                  }
                />
                {bands.map(({ id, name, color }) => (
                  <Area
                    key={id}
                    dataKey={id}
                    name={name}
                    // Its edges keep their order, so a band never dips under
                    // the one below it
                    type="bumpX"
                    stackId="artists"
                    fill={color}
                    fillOpacity={dimmed(id) ? 0.15 : 1}
                    stroke="var(--background)"
                    strokeWidth={1.5}
                    activeDot={false}
                    isAnimationActive={false}
                    onMouseEnter={() => setHovered(id)}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className={s.sharesColumns}>
          {steps.map((step) => (
            <div key={step.start} className={s.sharesColumn}>
              <div className={s.sharesLabel}>{label(step)}</div>
              {step.artists.map((item) => (
                <Link
                  key={item.id}
                  to={`/artist/${item.id}`}
                  title={item.artist.name}
                  className={clsx(s.chip, dimmed(item.id) && s.dimmed)}
                  {...hover(item.id)}>
                  <span className={s.chipName}>
                    <span
                      className={s.swatch}
                      style={{ backgroundColor: colorOf.get(item.id) }}
                    />
                    <span className={s.chipText}>{item.artist.name}</span>
                    <span className={clsx(s.chipValue, "number")}>
                      {t.value(item, measure)}
                    </span>
                  </span>
                  <span
                    className={s.chipBar}
                    style={{
                      width: `${(100 * listeningOf(measure, item)) / listeningOf(measure, step.artists[0]!)}%`,
                      backgroundColor: colorOf.get(item.id),
                    }}
                  />
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
  );
}
