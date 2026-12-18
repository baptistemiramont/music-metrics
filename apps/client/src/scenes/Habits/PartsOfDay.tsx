import { Skeleton, Tab, Tabs } from "@mui/material";
import { useState } from "react";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { PartOfDay, PartOfDayListening } from "../../services/apis/habits";
import { Measure } from "../../services/timeline";
import Row, { itemOf } from "../Recap/Row";
import { formatHour } from "../Recap/texts";
import { formatShare, measuredOf } from "./texts";
import s from "./index.module.css";

const NAMES: Record<PartOfDay, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};
const TABS = ["Artists", "Songs"] as const;
// The items of a part shown while they load
const SHOWN = 5;

interface PartsOfDayProps {
  // Null while they load
  parts: PartOfDayListening[] | null;
  measure: Measure;
}

// The artists or the songs of each part of the day the most listened to, each
// with its share of the part, and the share of each part
export default function PartsOfDay({ parts, measure }: PartsOfDayProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Artists");
  const total = (parts ?? []).reduce(
    (sum, part) => sum + measuredOf(measure, part),
    0,
  );

  return (
    <TitleCard
      title="Parts of the day"
      info="Your listens of the morning, from 05:00 to 11:00, of the afternoon to 17:00, of the evening to 22:00 and of the night to 05:00"
      right={
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          textColor="secondary"
          className={s.tabs}>
          {TABS.map((name) => (
            <Tab key={name} label={name} value={name} className={s.tab} />
          ))}
        </Tabs>
      }
      wrapRight>
      <div className={s.parts}>
        {parts === null
          ? Object.keys(NAMES).map((part) => (
              <section key={part}>
                <Skeleton width={160} height={32} />
                {Array.from({ length: SHOWN }, (_, i) => (
                  <Skeleton key={i} height={48} />
                ))}
              </section>
            ))
          : parts.map((part) => {
              const items =
                tab === "Artists"
                  ? part.artists.map((item) => ({
                      ...item,
                      ...itemOf("artists", item),
                    }))
                  : part.songs.map((item) => ({
                      ...item,
                      ...itemOf("songs", item),
                    }));
              return (
                <section key={part.part}>
                  <div className={s.partTitle}>
                    <Text element="h4" size="normal">
                      {NAMES[part.part]}
                    </Text>
                    <Text size="small" greyed>
                      {formatHour(part.from)} to {formatHour(part.to)},{" "}
                      {formatShare(measuredOf(measure, part), total)}
                    </Text>
                  </div>
                  {items.length === 0 ? (
                    <Text size="normal" greyed>
                      Nothing played
                    </Text>
                  ) : (
                    <ol className={s.list}>
                      {items.map((item, i) => (
                        <Row
                          key={item.id}
                          place={i + 1}
                          images={item.images}
                          round={item.round}
                          name={item.name}
                          detail={item.detail}
                          value={formatShare(
                            measuredOf(measure, item),
                            measuredOf(measure, part),
                          )}
                        />
                      ))}
                    </ol>
                  )}
                </section>
              );
            })}
      </div>
    </TitleCard>
  );
}
