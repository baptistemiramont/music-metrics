import { Skeleton } from "@mui/material";
import { useSelector } from "react-redux";
import StackedBar from "../../components/charts/StackedBar";
import InlineArtist from "../../components/InlineArtist";
import { ShowAll, useUnfolding } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import Tooltip from "../../components/Tooltip";
import SeriesValue from "../../components/Tooltip/SeriesValue";
import WeeksCurve from "../../components/WeeksCurve";
import { api } from "../../services/apis/api";
import {
  HookedSong,
  HooksOfPeriod,
  HookStep,
} from "../../services/apis/habits";
import { getColor } from "../../services/colors";
import { formatNumber } from "../../services/numbers";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import Row, { itemOf } from "../Recap/Row";
import { formatDate, formatMonthInSentence } from "../../services/statsDays";
import { SeriesLegend } from "./Legends";
import { formatShare, texts } from "./texts";
import s from "./index.module.css";

// The songs shown while they load
const SHOWN = 5;

interface HookRowProps {
  hook: HookedSong;
  place: number;
}

// A song that hooked the account, by its strongest hook in the period
export function HookRow({ hook, place }: HookRowProps) {
  const { name, images } = itemOf("songs", hook);
  return (
    <Row
      place={place}
      images={images}
      name={name}
      detail={
        <Text size="small" greyed element="div">
          <InlineArtist artist={hook.artist} size="small" greyed />
          {texts().hooks.detail(
            hook.kind === "comeback",
            formatDate(hook.start),
            hook.weeks,
          )}
        </Text>
      }
      value={sharedTexts().count.listens(hook.plays)}
      curve={<WeeksCurve curve={hook.curve} weeks={hook.weeks} />}
    />
  );
}

// The series of the hooks per step, from the bottom up
const STEP_SERIES = ["firstsNotLate", "clickedLate", "comebacks"] as const;

// The hooks of each month or year of the period, the new ones, those that
// clicked late and the comebacks stacked
function HooksPerStep({ steps }: { steps: HookStep[] }) {
  const t = texts().hooks;
  const byYear = steps[0]!.step.length === 4;
  const labels = steps.map(({ step }) =>
    byYear ? step : formatMonthInSentence(step),
  );
  // Each step at its place, its label told apart
  const data = steps.map(({ firsts, clickedLate, comebacks }, x) => ({
    x,
    firstsNotLate: firsts - clickedLate,
    clickedLate,
    comebacks,
  }));

  return (
    <div>
      <div className={s.stepsTitle}>
        <Text size="small" greyed>
          {byYear ? t.perYear : t.perMonth}
        </Text>
        <SeriesLegend
          series={STEP_SERIES.map((key, index) => ({
            key,
            name: t[key],
            color: getColor(index),
          }))}
        />
      </div>
      <div className={s.steps}>
        <StackedBar
          data={data}
          keys={[...STEP_SERIES]}
          xFormat={(x: number) => labels[x] ?? ""}
          yFormat={formatNumber}
          integers
          customTooltip={
            <Tooltip<typeof data>
              title={({ x }) => labels[x]}
              value={(_, value, root) => (
                <SeriesValue
                  color={root.color}
                  name={t[root.dataKey as (typeof STEP_SERIES)[number]]}
                  value={formatNumber(value)}
                />
              )}
            />
          }
        />
      </div>
    </div>
  );
}

interface HookNumber {
  label: string;
  value: string;
  legend: string;
}

interface HooksProps {
  // The hooks of the period, null while they load
  period: HooksOfPeriod | null;
}

// The songs that hooked the account in the period, or came back: how many
// hooks, how they came, how long they lasted, how many in each month or year,
// and the songs of the strongest, all of them on demand
export default function Hooks({ period }: HooksProps) {
  const t = texts().hooks;
  const { interval } = useSelector(selectRawIntervalDetail);
  const songs = useUnfolding(
    period?.songs ?? null,
    api.getHookedSongs,
    interval.start,
    interval.end,
  );
  const firsts = period ? period.hooks - period.comebacks : 0;
  const numbers: HookNumber[] = period
    ? [
        {
          label: t.hooks,
          value: formatNumber(period.hooks),
          legend: t.hooksLegend(firsts, period.comebacks),
        },
        {
          label: t.clickedLate,
          value: firsts > 0 ? formatShare(period.clickedLate, firsts) : t.none,
          legend: t.clickedLateLegend,
        },
        {
          label: t.hookedFor,
          value: sharedTexts().count.weeks(
            Math.round(period.averageWeeks ?? 0),
          ),
          legend: t.onAverage,
        },
        {
          label: t.stillThere,
          value:
            period.yearLater.counted > 0
              ? formatShare(period.yearLater.kept, period.yearLater.counted)
              : t.tooEarly,
          legend: period.yearLater.counted > 0 ? t.yearLater : t.noYearLater,
        },
      ]
    : [];

  return (
    <TitleCard title={t.title} info={t.info}>
      {period === null ? (
        <ol className={s.list}>
          {Array.from({ length: SHOWN }, (_, i) => (
            <Skeleton key={i} height={48} />
          ))}
        </ol>
      ) : period.hooks === 0 ? (
        <Text size="normal" greyed>
          {t.empty}
        </Text>
      ) : (
        <div className={s.hooks}>
          <dl className={s.numbers}>
            {numbers.map(({ label, value, legend }) => (
              <div key={label}>
                <dt>
                  <Text size="small" greyed>
                    {label}
                  </Text>
                </dt>
                <dd className={s.number}>{value}</dd>
                <dd>
                  <Text size="small" greyed>
                    {legend}
                  </Text>
                </dd>
              </div>
            ))}
          </dl>
          {period.perStep.length > 1 && <HooksPerStep steps={period.perStep} />}
          <div>
            <ol className={s.list}>
              {(songs.list?.items ?? []).map((hook, i) => (
                <HookRow key={hook.id} hook={hook} place={i + 1} />
              ))}
            </ol>
            <ShowAll state={songs} />
          </div>
        </div>
      )}
    </TitleCard>
  );
}
