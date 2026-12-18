import { Grid, Skeleton } from "@mui/material";
import TitleCard from "../../components/TitleCard";
import {
  CountedList,
  NewArtist,
  NewSongs,
  Returns,
} from "../../services/apis/discoveries";
import { formatNumber } from "../../services/numbers";
import { Measure } from "../../services/timeline";
import { formatShare, measuredOf } from "../Habits/texts";
import { Moment } from "../Recap/Moments";
import { texts } from "./texts";
import s from "./index.module.css";

interface DiscoveryNumbersProps {
  // Each null while it loads
  songs: NewSongs | null;
  artists: CountedList<NewArtist> | null;
  returns: Returns | null;
  measure: Measure;
}

const SIZE = { xs: 12, sm: 6, lg: 3 };

// How much of the period was new, and how much returned
export default function DiscoveryNumbers({
  songs,
  artists,
  returns,
  measure,
}: DiscoveryNumbersProps) {
  const t = texts();

  if (!songs || !artists || !returns) {
    const titles = [
      t.newArtists.title,
      t.newSongs.title,
      t.share.title,
      t.returns.number,
    ];
    return titles.map((title) => (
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
          title={t.newArtists.title}
          value={formatNumber(artists.count)}
          legend={t.newArtists.legend}
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title={t.newSongs.title}
          value={formatNumber(songs.count)}
          legend={t.newSongs.legend(songs.byKnownArtists)}
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title={t.share.title}
          value={formatShare(
            measuredOf(measure, songs.listened),
            measuredOf(measure, songs.periodListened),
          )}
          legend={t.share.legend}
        />
      </Grid>
      <Grid size={SIZE}>
        <Moment
          title={t.returns.number}
          value={formatNumber(returns.returns)}
          legend={t.returns.legend(returns.count)}
        />
      </Grid>
    </>
  );
}
