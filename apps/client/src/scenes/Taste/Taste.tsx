import { Grid } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import { Timesplit } from "@music-metrics/contract";
import Header from "../../components/Header";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import ArtistShares from "./ArtistShares";
import DecadesOverTime from "./DecadesOverTime";
import MusicalAge from "./MusicalAge";
import MusicalAgeOverTime from "./MusicalAgeOverTime";
import ReleaseYear from "./ReleaseYear";
import ReleaseYears from "./ReleaseYears";
import TopGenres from "./TopGenres";
import { texts } from "./texts";
import s from "./index.module.css";

// The genres shown, the best first
const GENRES_SHOWN = 10;

// The genres, the release years and the main artists over time of the listens
// of the period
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
  const shares = useAPI(api.getArtistShares, interval.start, interval.end);
  const years = period && (period[0]?.years ?? []);
  const [opened, setOpened] = useState<number>();
  // A year opened stays open while the period still has listens of it
  const openedYear = years?.some((year) => year.year === opened)
    ? opened
    : undefined;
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
            <ReleaseYears
              years={years}
              measure={measure}
              opened={openedYear}
              onOpen={setOpened}
            />
          </Grid>
          {openedYear !== undefined && (
            <Grid size={12}>
              <ReleaseYear
                year={openedYear}
                measure={measure}
                onClose={() => setOpened(undefined)}
              />
            </Grid>
          )}
          <Grid size={12}>
            <ArtistShares shares={shares} measure={measure} />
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
