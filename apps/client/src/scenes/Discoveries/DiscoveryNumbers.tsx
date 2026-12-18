import { Grid, Skeleton } from "@mui/material";
import TitleCard from "../../components/TitleCard";
import {
  CountedList,
  NewArtist,
  NewSongs,
  Returns,
} from "../../services/apis/discoveries";
import { formatNumber, plural } from "../../services/numbers";
import { Measure } from "../../services/timeline";
import { formatShare, measuredOf } from "../Habits/texts";
import { Moment } from "../Recap/Moments";
import s from "./index.module.css";

interface DiscoveryNumbersProps {
  // Each null while it loads
  songs: NewSongs | null;
  artists: CountedList<NewArtist> | null;
  returns: Returns | null;
  measure: Measure;
}

const TITLES = ["New artists", "New songs", "New songs' share", "Returns"];
const SIZE = { xs: 12, sm: 6, lg: 3 };

// How much of the period was new, and how much returned
export default function DiscoveryNumbers({
  songs,
  artists,
  returns,
  measure,
}: DiscoveryNumbersProps) {
  if (!songs || !artists || !returns) {
    return TITLES.map((title) => (
      <Grid key={title} size={SIZE}>
        <TitleCard title={title} className={s.card}>
          <Skeleton width={140} height={44} />
          <Skeleton width={180} />
        </TitleCard>
      </Grid>
    ));
  }

  return (
    <>
      <Grid size={SIZE}>
        <Moment
          title="New artists"
          value={formatNumber(artists.count)}
          legend="Heard for the first time"
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title="New songs"
          value={formatNumber(songs.count)}
          legend={`${formatNumber(songs.byKnownArtists)} by artists you knew`}
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title="New songs' share"
          value={formatShare(
            measuredOf(measure, songs.listened),
            measuredOf(measure, songs.periodListened),
          )}
          legend="Of your listening in this period"
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title="Returns"
          value={formatNumber(returns.returns)}
          legend={`${plural(returns.count, "artist")} back after half a year`}
        />
      </Grid>
    </>
  );
}
