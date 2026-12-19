import { Tab, Tabs } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import ChartCard from "../../../components/ChartCard";
import LoadingImplementedChart from "../../../components/ImplementedCharts/LoadingImplementedChart";
import { Timeline } from "../../../services/apis/artists";
import { DateFormatter } from "../../../services/date";
import { selectStatMeasurement } from "../../../services/redux/modules/user/selector";
import MonthsChart from "./MonthsChart";
import SharesChart from "./SharesChart";
import { Story } from "./story";
import WeeksChart from "./WeeksChart";
import { texts } from "./texts";
import s from "./index.module.css";

const TABS = ["months", "weeks", "weekdays", "hours"] as const;
// Weeks start on Sunday, like the "this week" period
const WEEKDAYS = [7, 1, 2, 3, 4, 5, 6];
const HOURS = Array.from(Array(24).keys());

interface OverTimeProps<T extends Timeline> {
  timeline: T | null;
  // What the chart tells of the item beside its listens, read once loaded
  storyOf: (timeline: T) => Story;
  // The address of the listens of the item in a month, "YYYY-MM"
  historyOf: (month: string) => string;
}

// How an artist, a song or an album was listened to over its whole history
export default function OverTime<T extends Timeline>({
  timeline,
  storyOf,
  historyOf,
}: OverTimeProps<T>) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("months");
  const measure = useSelector(selectStatMeasurement);
  const t = texts().overTime;

  if (!timeline) {
    return <LoadingImplementedChart title={t.title} className={s.card} />;
  }
  const story = storyOf(timeline);

  return (
    <ChartCard
      title={t.title}
      className={s.card}
      right={
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          textColor="secondary"
          variant="scrollable"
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
      }>
      {tab === "months" && (
        <MonthsChart
          timeline={timeline}
          story={story.months}
          measure={measure}
          historyOf={historyOf}
        />
      )}
      {tab === "weeks" && timeline.weeks && (
        <WeeksChart weeks={timeline.weeks} story={story.weeks} />
      )}
      {tab === "weekdays" && (
        <SharesChart
          itemName={story.itemName}
          keys={WEEKDAYS}
          item={timeline.weekdays}
          overall={timeline.overall.weekdays}
          measure={measure}
          format={DateFormatter.fromIsoWeekday}
        />
      )}
      {tab === "hours" && (
        <SharesChart
          itemName={story.itemName}
          keys={HOURS}
          item={timeline.hours}
          overall={timeline.overall.hours}
          measure={measure}
          format={DateFormatter.fromNumberToHour}
        />
      )}
    </ChartCard>
  );
}
