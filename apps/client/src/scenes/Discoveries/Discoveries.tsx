import { Grid } from "@mui/material";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import InlineArtist from "../../components/InlineArtist";
import ListCard, { useList } from "../../components/ListCard";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { HOOKS_EMPTY, HOOKS_INFO, HookRow } from "../Habits/Hooks";
import { formatDate } from "../Habits/texts";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import DiscoveryNumbers from "./DiscoveryNumbers";
import s from "./index.module.css";

const LIST = { xs: 12, lg: 6 };

// What the account heard for the first time over the period, or again after
// a long break, and the songs that hooked it
export default function Discoveries() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const measure = useSelector(selectStatMeasurement);
  const songs = useList(api.getNewSongs, interval.start, interval.end);
  const artists = useList(api.getNewArtists, interval.start, interval.end);
  const returns = useList(api.getReturns, interval.start, interval.end);
  const hooked = useList(api.getHookedSongs, interval.start, interval.end);

  return (
    <div>
      <Header
        title="Discoveries"
        subtitle="What you heard for the first time, or again, over the time span on the right"
      />
      <div className={s.content}>
        <Grid container spacing={2}>
          <DiscoveryNumbers
            songs={songs.list}
            artists={artists.list}
            returns={returns.list}
            measure={measure}
          />
          <Grid size={LIST}>
            <ListCard
              title="New artists"
              info="Artists credited for the first time on one of your listens, as main or featured artists"
              empty="No new artist in this period"
              state={artists}
              row={(artist, place) => {
                const { name, images, round } = itemOf("artists", artist);
                return (
                  <Row
                    key={artist.id}
                    place={place}
                    images={images}
                    round={round}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        Since {formatDate(artist.firstListenedOn)}
                      </Text>
                    }
                    value={rankedValue(
                      measure,
                      artist.listens,
                      artist.durationMs,
                    )}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title="New songs"
              info="Songs you heard for the first time"
              empty="No new song in this period"
              state={songs}
              row={(song, place) => {
                const { name, images } = itemOf("songs", song);
                return (
                  <Row
                    key={song.id}
                    place={place}
                    images={images}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        <InlineArtist
                          artist={song.artist}
                          size="small"
                          greyed
                        />
                        {`, since ${formatDate(song.firstListenedOn)}${song.byKnownArtist ? "" : ", a new artist"}`}
                      </Text>
                    }
                    value={rankedValue(measure, song.listens, song.durationMs)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title="Back after a break"
              info="Artists you had heard 10 times at least, then not for half a year, and played again. Ranked by your listening since they returned"
              empty="No artist returned in this period"
              state={returns}
              row={(artistReturn, place) => {
                const { name, images, round } = itemOf("artists", artistReturn);
                return (
                  <Row
                    key={artistReturn.id}
                    place={place}
                    images={images}
                    round={round}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        {`Back ${formatDate(artistReturn.backOn)}, last heard ${formatDate(artistReturn.lastHeardOn)}${artistReturn.returns > 1 ? `, ${artistReturn.returns} returns` : ""}`}
                      </Text>
                    }
                    value={rankedValue(
                      measure,
                      artistReturn.listens,
                      artistReturn.durationMs,
                    )}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title="Hooked songs"
              info={`${HOOKS_INFO}. Each song shows once, by its strongest hook`}
              empty={HOOKS_EMPTY}
              state={hooked}
              row={(hook, place) => (
                <HookRow key={hook.id} hook={hook} place={place} />
              )}
            />
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
