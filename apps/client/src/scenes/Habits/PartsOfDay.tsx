import { Skeleton, Tab, Tabs } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import { ShowAll, useUnfolding } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import {
  PartList,
  PartOfDay,
  PartOfDayListening,
} from "../../services/apis/habits";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import { Measure } from "../../services/timeline";
import Row, { itemOf } from "../Recap/Row";
import { formatHour } from "../Recap/texts";
import { formatShare, measuredOf, texts } from "./texts";
import s from "./index.module.css";

const PARTS: PartOfDay[] = ["morning", "afternoon", "evening", "night"];
const TABS: PartList[] = ["artists", "songs"];
// The items of a part shown while they load
const SHOWN = 5;

interface PartSectionProps {
  part: PartOfDayListening;
  listed: PartList;
  measure: Measure;
  // All the listening of the parts
  total: number;
}

// A part of the day, its share of the listening and its songs or its artists
// the most listened to, all of them on demand
function PartSection({ part, listed, measure, total }: PartSectionProps) {
  const t = texts().parts;
  const { interval } = useSelector(selectRawIntervalDetail);
  const state = useUnfolding(
    part[listed],
    api.getPartOfDay,
    interval.start,
    interval.end,
    part.part,
    listed,
  );
  const items = (state.list?.items ?? []).map((item) => ({
    ...item,
    ...itemOf(listed, item),
  }));

  return (
    <section>
      <div className={s.partTitle}>
        <Text element="h4" size="normal">
          {t.names[part.part]}
        </Text>
        <Text size="small" greyed>
          {t.hours(formatHour(part.from), formatHour(part.to))},{" "}
          {formatShare(measuredOf(measure, part), total)}
        </Text>
      </div>
      {items.length === 0 ? (
        <Text size="normal" greyed>
          {t.nothingPlayed}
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
      <ShowAll state={state} />
    </section>
  );
}

interface PartsOfDayProps {
  // Null while they load
  parts: PartOfDayListening[] | null;
  measure: Measure;
}

// The artists or the songs of each part of the day the most listened to, all
// of them on demand, each with its share of the part, and the share of each
// part
export default function PartsOfDay({ parts, measure }: PartsOfDayProps) {
  const [tab, setTab] = useState<PartList>("artists");
  const t = texts().parts;
  const total = (parts ?? []).reduce(
    (sum, part) => sum + measuredOf(measure, part),
    0,
  );

  return (
    <TitleCard
      title={t.title}
      info={t.info}
      right={
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          textColor="secondary"
          className={s.tabs}>
          {TABS.map((name) => (
            <Tab
              key={name}
              label={t.tabs[name]}
              value={name}
              className={s.tab}
            />
          ))}
        </Tabs>
      }
      wrapRight>
      <div className={s.parts}>
        {parts === null
          ? PARTS.map((part) => (
              <section key={part}>
                <Skeleton width={160} height={32} />
                {Array.from({ length: SHOWN }, (_, i) => (
                  <Skeleton key={i} height={48} />
                ))}
              </section>
            ))
          : parts.map((part) => (
              <PartSection
                key={part.part}
                part={part}
                listed={tab}
                measure={measure}
                total={total}
              />
            ))}
      </div>
    </TitleCard>
  );
}
