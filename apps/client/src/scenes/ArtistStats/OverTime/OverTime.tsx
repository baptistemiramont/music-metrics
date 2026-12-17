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
import s from "./index.module.css";

const TITLE = "Over time";
const TABS = ["Months", "Weeks", "Weekdays", "Hours"] as const;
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
  const [tab, setTab] = useState<(typeof TABS)[number]>("Months");
  const measure = useSelector(selectStatMeasurement);

  if (!timeline) {
    return <LoadingImplementedChart title={TITLE} className={className} />;
  }

  return (
    <ChartCard
      title={TITLE}
      className={className}
      right={
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          textColor="secondary"
          variant="scrollable"
          className={s.tabs}>
          {TABS.map((name) => (
            <Tab key={name} label={name} value={name} className={s.tab} />
          ))}
        </Tabs>
      }>
      {tab === "Months" && (
        <MonthsChart timeline={timeline} measure={measure} />
      )}
      {tab === "Weeks" && timeline.weeks && (
        <WeeksChart
          weeks={timeline.weeks}
          eras={timeline.eras}
          artistName={artistName}
        />
      )}
      {tab === "Weekdays" && (
        <SharesChart
          keys={WEEKDAYS}
          item={timeline.weekdays}
          overall={timeline.overall.weekdays}
          measure={measure}
          format={DateFormatter.fromIsoWeekday}
        />
      )}
      {tab === "Hours" && (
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
