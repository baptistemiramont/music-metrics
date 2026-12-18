import { Tab, Tabs } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import ChartCard from "../../../components/ChartCard";
import LoadingImplementedChart from "../../../components/ImplementedCharts/LoadingImplementedChart";
import { ArtistTimelineResponse } from "../../../services/apis/artists";
import { DateFormatter } from "../../../services/date";
import { selectStatMeasurement } from "../../../services/redux/modules/user/selector";
import MonthsChart from "./MonthsChart";
import SharesChart from "./SharesChart";
import WeeksChart from "./WeeksChart";
import { texts } from "./texts";
import s from "./index.module.css";

const TABS = ["months", "weeks", "weekdays", "hours"] as const;
// Weeks start on Sunday, like the "this week" period
const WEEKDAYS = [7, 1, 2, 3, 4, 5, 6];
const HOURS = Array.from(Array(24).keys());

interface OverTimeProps {
  timeline: ArtistTimelineResponse | null;
  artistName: string;
  className?: string;
}

// How the artist was listened to over its whole history
export default function OverTime({
  timeline,
  artistName,
  className,
}: OverTimeProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("months");
  const measure = useSelector(selectStatMeasurement);
  const t = texts().overTime;

  if (!timeline) {
    return <LoadingImplementedChart title={t.title} className={className} />;
  }

  return (
    <ChartCard
      title={t.title}
      className={className}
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
        <MonthsChart timeline={timeline} measure={measure} />
      )}
      {tab === "weeks" && timeline.weeks && (
        <WeeksChart
          weeks={timeline.weeks}
          eras={timeline.eras}
          artistName={artistName}
        />
      )}
      {tab === "weekdays" && (
        <SharesChart
          keys={WEEKDAYS}
          item={timeline.weekdays}
          overall={timeline.overall.weekdays}
          measure={measure}
          format={DateFormatter.fromIsoWeekday}
        />
      )}
      {tab === "hours" && (
        <SharesChart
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
