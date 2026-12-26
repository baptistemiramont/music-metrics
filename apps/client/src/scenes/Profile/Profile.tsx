import { Grid, Skeleton } from "@mui/material";
import { useSelector } from "react-redux";
import { Timesplit } from "@music-metrics/contract";
import Avatar from "../../components/Avatar";
import Header from "../../components/Header";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { wholeHistory } from "../../services/intervals";
import {
  selectStatMeasurement,
  selectUser,
} from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDate } from "../../services/statsDays";
import { LongestStreak } from "../Habits/DayNumbers";
import { texts as habitsTexts } from "../Habits/texts";
import MusicalAge from "../Taste/MusicalAge";
import TopGenres from "../Taste/TopGenres";
import Bests from "./Bests";
import { texts } from "./texts";
import s from "./index.module.css";

// The genres shown, the best first
const GENRES_SHOWN = 5;
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

// The time listened in hours, but in minutes under an hour, so that a
// history just begun does not read as 0 hours
function timeListened(ms: number) {
  const { count } = sharedTexts();
  return ms < HOUR_MS
    ? count.minutes(Math.round(ms / MINUTE_MS))
    : count.hours(Math.round(ms / HOUR_MS));
}

// The account and its whole listening history: when it began and what it
// adds up to, its longest streak, its musical age, its genres and its number
// ones. No period to choose, the page covers them all.
export default function Profile() {
  const user = useSelector(selectUser);
  const measure = useSelector(selectStatMeasurement);
  const { start, end } = wholeHistory(user);
  const days = useAPI(api.getListeningDays, start, end);
  const songs = useAPI(api.songsPer, start, end, Timesplit.all);
  const time = useAPI(api.timePer, start, end, Timesplit.all);
  const artists = useAPI(api.differentArtistsPer, start, end, Timesplit.all);
  const genres = useAPI(api.getGenres, start, end, GENRES_SHOWN);
  const releaseYears = useAPI(
    api.getReleaseYearsPer,
    start,
    end,
    Timesplit.all,
  );

  if (!user) {
    return null;
  }

  const t = texts();
  const { dayNumbers } = habitsTexts();
  const { count } = sharedTexts();
  // The listening days come in order, the first one first
  const firstDay = days?.days[0]?.day;
  const totals =
    days && songs && time && artists
      ? firstDay
        ? [
            t.since(formatDate(firstDay)),
            count.listens(songs[0]?.count ?? 0),
            timeListened(time[0]?.count ?? 0),
            count.songs(songs[0]?.differents ?? 0),
            count.artists(artists[0]?.differents ?? 0),
          ].join(" | ")
        : t.empty
      : null;
  const years = releaseYears && (releaseYears[0]?.years ?? []);

  return (
    <div>
      <Header
        left={<Avatar name={user.username} size={56} className={s.avatar} />}
        title={user.username}
        subtitle={t.subtitle}
        hideInterval
      />
      <div className={s.content}>
        <Text size="normal" greyed element="p" className={s.totals}>
          {totals ?? <Skeleton width={360} />}
        </Text>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            {days ? (
              <LongestStreak streak={days.longestStreak} />
            ) : (
              <TitleCard title={dayNumbers.longestStreak} className={s.card}>
                <Skeleton width={140} height={44} />
                <Skeleton width={180} />
              </TitleCard>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <MusicalAge
              years={years}
              measure={measure}
              year={end.getFullYear()}
            />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Bests start={start} end={end} measure={measure} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <TopGenres genres={genres} measure={measure} shown={GENRES_SHOWN} />
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
