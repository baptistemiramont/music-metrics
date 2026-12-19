import { Skeleton } from "@mui/material";
import InlineArtist from "../../components/InlineArtist";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import WeeksCurve from "../../components/WeeksCurve";
import { HookedSong, HooksOfPeriod } from "../../services/apis/habits";
import { formatNumber } from "../../services/numbers";
import { sharedTexts } from "../../services/sharedTexts";
import Row, { itemOf } from "../Recap/Row";
import { formatDate } from "../../services/statsDays";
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
// hooks, how they came, how long they lasted, and the songs of the strongest
export default function Hooks({ period }: HooksProps) {
  const t = texts().hooks;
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
          <ol className={s.list}>
            {period.songs.map((hook, i) => (
              <HookRow key={hook.id} hook={hook} place={i + 1} />
            ))}
          </ol>
        </div>
      )}
    </TitleCard>
  );
}
