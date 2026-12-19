import { Grid } from "@mui/material";
import { startOfToday } from "date-fns";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { useOpenDay } from "../../services/hooks/useOpenDay";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import DayNumbers from "./DayNumbers";
import Hooks from "./Hooks";
import ListeningCalendar from "./ListeningCalendar";
import PartsOfDay from "./PartsOfDay";
import { texts } from "./texts";
import TypicalWeek from "./TypicalWeek";
import s from "./index.module.css";

// When the account listens, day after day: its days, its calendar, its
// typical week, its parts of the day and the songs that hooked it over the
// period
export default function Habits() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const measure = useSelector(selectStatMeasurement);
  const days = useAPI(api.getListeningDays, interval.start, interval.end);
  const week = useAPI(api.getTypicalWeek, interval.start, interval.end);
  const parts = useAPI(api.getPartsOfDay, interval.start, interval.end);
  const hooks = useAPI(api.getHooksOfPeriod, interval.start, interval.end);
  const open = useOpenDay();
  const openDay = (day: string) => days && open(days.timezone, day);

  return (
    <div>
      <Header
        title={sharedTexts().pages.habits}
        subtitle={texts().habits.subtitle}
      />
      <div className={s.content}>
        <Grid container spacing={2}>
          <DayNumbers
            days={days}
            measure={measure}
            // The current streak tells of today. Until the days come, the
            // cards that load guess it in the time zone of the browser.
            reachesToday={
              days ? days.to === days.today : interval.end >= startOfToday()
            }
            openDay={openDay}
          />
          <Grid size={12}>
            <ListeningCalendar
              days={days}
              measure={measure}
              openDay={openDay}
            />
          </Grid>
          <Grid size={12}>
            <TypicalWeek week={week} measure={measure} />
          </Grid>
          <Grid size={12}>
            <PartsOfDay parts={parts} measure={measure} />
          </Grid>
          <Grid size={12}>
            <Hooks period={hooks} />
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
