import { Grid } from "@mui/material";
import { startOfToday } from "date-fns";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { useNavigate } from "../../services/hooks/useNavigate";
import { setDataInterval } from "../../services/redux/modules/user/reducer";
import { instantsOfDay } from "../../services/calendar";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { intervalDetailToRedux } from "../../services/redux/modules/user/utils";
import { useAppDispatch } from "../../services/redux/tools";
import { sharedTexts } from "../../services/sharedTexts";
import { Timesplit } from "../../services/types";
import DayNumbers from "./DayNumbers";
import Hooks from "./Hooks";
import ListeningCalendar from "./ListeningCalendar";
import PartsOfDay from "./PartsOfDay";
import { texts } from "./texts";
import s from "./index.module.css";

// The tops of the app over a day, "YYYY-MM-DD" of the time zone of the
// statistics
function useOpenDay() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  return (timezone: string, day: string) => {
    dispatch(
      setDataInterval(
        intervalDetailToRedux({
          type: "custom",
          name: "custom",
          // To its last instant, for the period to read as the day alone
          interval: {
            ...instantsOfDay(timezone, day),
            timesplit: Timesplit.hour,
          },
        }),
      ),
    );
    navigate("/top/songs");
  };
}

// When the account listens, day after day: its days, its calendar, its parts
// of the day and the songs that hooked it over the period
export default function Habits() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const measure = useSelector(selectStatMeasurement);
  const days = useAPI(api.getListeningDays, interval.start, interval.end);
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
