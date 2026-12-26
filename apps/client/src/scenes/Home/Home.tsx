import { Grid, useMediaQuery } from "@mui/material";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import ArtistsListened from "../../components/ImplementedCards/ArtistsListened";
import BestArtist from "../../components/ImplementedCards/BestArtist";
import BestSong from "../../components/ImplementedCards/BestSong";
import DifferentSongs from "../../components/ImplementedCards/DifferentSongs";
import SongsListened from "../../components/ImplementedCards/SongsListened";
import TimeListened from "../../components/ImplementedCards/TimeListened";
import ListeningRepartition from "../../components/ImplementedCharts/ListeningRepartition";
import TimeListenedPer from "../../components/ImplementedCharts/TimeListenedPer";
import { selectUser } from "../../services/redux/modules/user/selector";
import s from "./index.module.css";
import Streak from "./Streak";
import { texts } from "./texts";

export default function Home() {
  const user = useSelector(selectUser);
  // Narrower, the streak beside the period would cut the title
  const streakBesidePeriod = useMediaQuery("(min-width: 1101px)");

  if (!user) {
    return null;
  }

  const t = texts();

  return (
    <div className={s.root}>
      <Header
        title={t.welcome(user.username)}
        tinyTitle={t.tinyTitle}
        subtitle={t.subtitle}
        underTitle={!streakBesidePeriod && <Streak tiny />}
        right={streakBesidePeriod && <Streak />}
      />
      <div className={s.content}>
        <Grid container spacing={2} sx={{ alignItems: "stretch" }}>
          <Grid size={{ xs: 6, lg: 3 }}>
            <SongsListened />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <TimeListened />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <ArtistsListened />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <DifferentSongs />
          </Grid>
        </Grid>
        <Grid
          container
          spacing={2}
          className={s.details}
          sx={{ alignItems: "stretch" }}>
          {/* Below md, the best artist and the best song share a row under the
              key numbers, and the charts come after them */}
          <Grid
            size={{ xs: 12, md: 6, lg: 8 }}
            sx={{ order: { xs: 1, md: 0 } }}>
            <TimeListenedPer className={s.timelisten} />
          </Grid>
          <Grid size={{ xs: 6, lg: 4 }}>
            <BestArtist />
          </Grid>
          <Grid
            size={{ xs: 12, md: 6, lg: 8 }}
            sx={{ order: { xs: 1, md: 0 } }}>
            <ListeningRepartition className={s.timelisten} />
          </Grid>
          <Grid size={{ xs: 6, lg: 4 }}>
            <BestSong />
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
