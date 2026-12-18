import { Grid } from "@mui/material";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { Timesplit } from "../../services/types";
import DecadesOverTime from "./DecadesOverTime";
import MusicalAge from "./MusicalAge";
import MusicalAgeOverTime from "./MusicalAgeOverTime";
import ReleaseYears from "./ReleaseYears";
import TopGenres from "./TopGenres";
import { texts } from "./texts";
import s from "./index.module.css";

// The genres shown, the best first
const GENRES_SHOWN = 10;

// The genres and the release years of the listens of the period
export default function Taste() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const measure = useSelector(selectStatMeasurement);
  const genres = useAPI(
    api.getGenres,
    interval.start,
    interval.end,
    GENRES_SHOWN,
  );
  const period = useAPI(
    api.getReleaseYearsPer,
    interval.start,
    interval.end,
    Timesplit.all,
  );
  // Shared by the charts over time
  const steps = useAPI(
    api.getReleaseYearsPer,
    interval.start,
    interval.end,
    interval.timesplit,
  );
  const years = period && (period[0]?.years ?? []);
  // The musical age is told in the year the period ends
  const ageYear = interval.end.getFullYear();

  return (
    <div>
      <Header title={sharedTexts().pages.taste} subtitle={texts().subtitle} />
      <div className={s.content}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <MusicalAge years={years} measure={measure} year={ageYear} />
          </Grid>
          <Grid size={{ xs: 12, lg: 8 }}>
            <ReleaseYears years={years} measure={measure} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <TopGenres genres={genres} measure={measure} shown={GENRES_SHOWN} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <div className={s.overtime}>
              <MusicalAgeOverTime steps={steps} measure={measure} />
              <DecadesOverTime steps={steps} measure={measure} />
            </div>
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
