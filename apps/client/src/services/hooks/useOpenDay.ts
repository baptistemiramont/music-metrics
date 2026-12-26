import { Timesplit } from "@music-metrics/contract";
import { instantsOfDay } from "../calendar";
import { setDataInterval } from "../redux/modules/user/reducer";
import { intervalDetailToRedux } from "../redux/modules/user/utils";
import { useAppDispatch } from "../redux/tools";
import { useNavigate } from "./useNavigate";

// The tops of the app over a day, "YYYY-MM-DD" of the time zone of the
// statistics
export function useOpenDay() {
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
