import { Skeleton } from "@mui/material";
import InlineArtist from "../../components/InlineArtist";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { HooksOfPeriod } from "../../services/apis/habits";
import { formatNumber, plural } from "../../services/numbers";
import Row, { itemOf } from "../Recap/Row";
import { formatDate, formatShare } from "./texts";
import s from "./index.module.css";

// The songs shown while they load
const SHOWN = 5;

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
  const firsts = period ? period.hooks - period.comebacks : 0;
  const numbers: HookNumber[] = period
    ? [
        {
          label: "Hooks",
          value: formatNumber(period.hooks),
          legend: `${formatNumber(firsts)} new, ${formatNumber(period.comebacks)} came back`,
        },
        {
          label: "Clicked late",
          value: firsts > 0 ? formatShare(period.clickedLate, firsts) : "None",
          legend: "Known 2 months or more before",
        },
        {
          label: "Hooked for",
          value: plural(Math.round(period.averageWeeks ?? 0), "week"),
          legend: "On average",
        },
        {
          label: "Still there",
          value:
            period.yearLater.counted > 0
              ? formatShare(period.yearLater.kept, period.yearLater.counted)
              : "Too early",
          legend:
            period.yearLater.counted > 0
              ? "Played again a year after"
              : "No year after is over yet",
        },
      ]
    : [];

  return (
    <TitleCard
      title="Hooked songs"
      info="A song hooks you when you play it about twice a week or more for weeks, 12 times at least. It comes back when it hooks you again after 12 weeks without">
      {period === null ? (
        <ol className={s.list}>
          {Array.from({ length: SHOWN }, (_, i) => (
            <Skeleton key={i} height={48} />
          ))}
        </ol>
      ) : period.hooks === 0 ? (
        <Text size="normal" greyed>
          No song hooked you in this period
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
            {period.songs.map((hook, i) => {
              const { name, images } = itemOf("songs", hook);
              return (
                <Row
                  key={hook.id}
                  place={i + 1}
                  images={images}
                  name={name}
                  detail={
                    <Text size="small" greyed element="div">
                      <InlineArtist artist={hook.artist} size="small" greyed />
                      {`, ${hook.kind === "comeback" ? "came back" : "from"} ${formatDate(hook.start)} for ${plural(hook.weeks, "week")}`}
                    </Text>
                  }
                  value={plural(hook.plays, "listen")}
                />
              );
            })}
          </ol>
        </div>
      )}
    </TitleCard>
  );
}
