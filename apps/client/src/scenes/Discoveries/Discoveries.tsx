import { Grid } from "@mui/material";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import InlineArtist from "../../components/InlineArtist";
import ListCard, { useList } from "../../components/ListCard";
import Text from "../../components/Text";
import WeeksCurve from "../../components/WeeksCurve";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { HookRow } from "../Habits/Hooks";
import { texts as habitsTexts } from "../Habits/texts";
import { formatDate, formatRelease } from "../../services/statsDays";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import DiscoveryNumbers from "./DiscoveryNumbers";
import Exploration from "./Exploration";
import LastingShare from "./LastingShare";
import { texts } from "./texts";
import s from "./index.module.css";

const LIST = { xs: 12, lg: 6 };

// What the account heard for the first time over the period, or again after
// a long break, the songs that hooked it and the artists it dove into, the
// releases of the period, its late discoveries, its exploration over time and
// what became of the artists it discovered
export default function Discoveries() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const measure = useSelector(selectStatMeasurement);
  const songs = useList(api.getNewSongs, interval.start, interval.end);
  const artists = useList(api.getNewArtists, interval.start, interval.end);
  const returns = useList(api.getReturns, interval.start, interval.end);
  const hooked = useList(api.getHookedSongs, interval.start, interval.end);
  const dives = useList(api.getDeepDives, interval.start, interval.end);
  const releases = useList(api.getReleases, interval.start, interval.end);
  const late = useList(api.getLateDiscoveries, interval.start, interval.end);
  const lasting = useList(
    api.getLastingDiscoveries,
    interval.start,
    interval.end,
  );
  const exploration = useAPI(
    api.getExploration,
    interval.start,
    interval.end,
    interval.timesplit,
  );
  const t = texts();
  const hooks = habitsTexts().hooks;

  return (
    <div>
      <Header title={sharedTexts().pages.discoveries} subtitle={t.subtitle} />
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
              title={t.newArtists.title}
              info={t.newArtists.info}
              empty={t.newArtists.empty}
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
                        {t.newArtists.since(formatDate(artist.firstListenedOn))}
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
              title={t.newSongs.title}
              info={t.newSongs.info}
              empty={t.newSongs.empty}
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
                        {t.newSongs.since(
                          formatDate(song.firstListenedOn),
                          song.byKnownArtist,
                        )}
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
              title={hooks.title}
              info={t.hooked.info(hooks.info)}
              empty={hooks.empty}
              state={hooked}
              row={(hook, place) => (
                <HookRow key={hook.id} hook={hook} place={place} />
              )}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.dives.title}
              info={t.dives.info}
              empty={t.dives.empty}
              state={dives}
              row={(dive, place) => {
                const { name, images, round } = itemOf("artists", dive);
                return (
                  <Row
                    key={dive.id}
                    place={place}
                    images={images}
                    round={round}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        {t.dives.detail(
                          dive.kind === "comeback",
                          formatDate(dive.start),
                          dive.weeks,
                          dive.ongoing,
                        )}
                      </Text>
                    }
                    value={sharedTexts().count.listens(dive.plays)}
                    curve={<WeeksCurve curve={dive.curve} weeks={dive.weeks} />}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.returns.title}
              info={t.returns.info}
              empty={t.returns.empty}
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
                        {t.returns.detail(
                          formatDate(artistReturn.backOn),
                          formatDate(artistReturn.lastHeardOn),
                          artistReturn.returns,
                        )}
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
              title={t.lasting.title}
              info={t.lasting.info}
              empty={
                lasting.list && lasting.list.faded + lasting.list.tooSoon > 0
                  ? t.lasting.noneLasted(lasting.list.tooSoon > 0)
                  : t.lasting.empty
              }
              state={lasting}
              header={
                lasting.list && <LastingShare discoveries={lasting.list} />
              }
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
                        {t.lasting.firstHeard(
                          formatDate(artist.firstListenedOn),
                        )}
                      </Text>
                    }
                    value={t.lasting.afterThreeMonths(
                      rankedValue(measure, artist.listens, artist.durationMs),
                    )}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.releases.title}
              info={t.releases.info}
              empty={t.releases.empty}
              state={releases}
              row={(release, place) => {
                const { name, images } = itemOf("albums", release);
                return (
                  <Row
                    key={release.id}
                    place={place}
                    images={images}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        <InlineArtist
                          artist={release.artist}
                          size="small"
                          greyed
                        />
                        {t.releases.detail(
                          formatRelease(release.released),
                          release.delay,
                        )}
                      </Text>
                    }
                    value={rankedValue(
                      measure,
                      release.listens,
                      release.durationMs,
                    )}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.late.title}
              info={t.late.info}
              empty={t.late.empty}
              state={late}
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
                        {t.late.detail(song.releaseYear, song.yearsLater)}
                      </Text>
                    }
                    value={rankedValue(measure, song.listens, song.durationMs)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={12}>
            <Exploration steps={exploration} measure={measure} />
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
