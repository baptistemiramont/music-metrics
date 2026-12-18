import { Grid, Tab, Tabs } from "@mui/material";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import Header from "../../components/Header";
import InlineArtist from "../../components/InlineArtist";
import ListCard, { LoadingList, useList } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { Eras, QuietFor } from "../../services/apis/journey";
import { useAPI } from "../../services/hooks/hooks";
import { plural } from "../../services/numbers";
import { selectStatMeasurement } from "../../services/redux/modules/user/selector";
import { shortMonth } from "../ArtistStats/OverTime/texts";
import { HOOKS_INFO, HookRow } from "../Habits/Hooks";
import { formatDate } from "../Habits/texts";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import CurrentEra from "./CurrentEra";
import EraLists from "./EraLists";
import EraStrip from "./EraStrip";
import { delayText } from "./texts";
import s from "./index.module.css";

const LIST = { xs: 12, lg: 6 };
// The colours of the strip, given in turn
const SERIES = 8;

const QUIET: Record<QuietFor, string> = {
  "3m": "3 months",
  "6m": "6 months",
  "1y": "1 year",
};
const isQuietFor = (value: string | null): value is QuietFor =>
  value !== null && value in QUIET;

// A colour for each artist and each genre, in the order they first lead
const colorsOf = (eras: Eras | null) => {
  const colors = new Map<string, string>();
  for (const key of [
    ...(eras?.artists.map(({ artist }) => artist.id) ?? []),
    ...(eras?.genres.map(({ genre }) => genre) ?? []),
  ]) {
    if (!colors.has(key)) {
      colors.set(key, `var(--series-${(colors.size % SERIES) + 1})`);
    }
  }
  return colors;
};

// The whole listening history: its eras, the favorites it forgot, what was
// always there, the artists heard fast and the hooks of each year
export default function Journey() {
  const measure = useSelector(selectStatMeasurement);
  const [query, setQuery] = useSearchParams();
  const asked = query.get("since");
  const since = isQuietFor(asked) ? asked : "6m";
  const eras = useAPI(api.getEras);
  const forgottenSongs = useList(api.getForgottenSongs, since);
  const forgottenArtists = useList(api.getForgottenArtists, since);
  const songsAlwaysThere = useList(api.getSongsAlwaysThere);
  const artistsAlwaysThere = useList(api.getArtistsAlwaysThere);
  const fastest = useList(api.getFastestArtists);
  const hooks = useAPI(api.getHooksPerYear);
  const colors = colorsOf(eras);

  const quietTabs = (
    <Tabs
      value={since}
      onChange={(_, value: QuietFor) => {
        query.set("since", value);
        setQuery(query);
      }}
      textColor="secondary"
      className={s.tabs}>
      {Object.entries(QUIET).map(([value, label]) => (
        <Tab key={value} label={label} value={value} className={s.tab} />
      ))}
    </Tabs>
  );
  const forgottenEmpty = `Nothing you played 10 times or more has been quiet for ${QUIET[since]}`;

  return (
    <div>
      <Header
        title="Music journey"
        tinyTitle="Music journey"
        subtitle="Your whole listening history, from your first listen to today"
        hideInterval
      />
      <div className={s.content}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <CurrentEra eras={eras} />
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <EraStrip eras={eras} colors={colors} />
          </Grid>
          <EraLists eras={eras} colors={colors} />
          <Grid size={LIST}>
            <ListCard
              title="Forgotten songs"
              info="Songs you played 10 times at least, and not for the time chosen. Ranked by your listening"
              empty={forgottenEmpty}
              state={forgottenSongs}
              right={quietTabs}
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
                        {`, last heard ${formatDate(song.lastHeardOn)}, most in ${shortMonth(song.mostIn)}`}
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
              title="Forgotten artists"
              info="Artists credited on 10 of your listens at least, and on none for the time chosen. Played again after 6 months, they make a return. Ranked by your listening"
              empty={forgottenEmpty}
              state={forgottenArtists}
              right={quietTabs}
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
                        {`Last heard ${formatDate(artist.lastHeardOn)}, most in ${shortMonth(artist.mostIn)}`}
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
              title="Songs always there"
              info="Songs you played in 12 different months at least, the most months first"
              empty="No song played in 12 different months yet"
              state={songsAlwaysThere}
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
                        {`, since ${shortMonth(song.since)}`}
                      </Text>
                    }
                    value={plural(song.months, "month")}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title="Artists always there"
              info="Artists credited on your listens in 12 different months at least, the most months first"
              empty="No artist credited in 12 different months yet"
              state={artistsAlwaysThere}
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
                        {`Since ${shortMonth(artist.since)}, ${plural(artist.listens, "listen")}`}
                      </Text>
                    }
                    value={plural(artist.months, "month")}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title="Fastest on"
              info="Artists whose albums and singles you heard the soonest after they came out, by the median days to their first listen. 3 releases at least, dated to the day and out since your first listen, compilations left out"
              empty="No artist with 3 releases dated to the day yet"
              state={fastest}
              row={(fast, place) => {
                const { name, images, round } = itemOf("artists", fast);
                return (
                  <Row
                    key={fast.id}
                    place={place}
                    images={images}
                    round={round}
                    name={name}
                    detail={
                      <Text size="small" greyed element="div">
                        {`${plural(fast.releases, "release")}${fast.dayOne > 0 ? `, ${fast.dayOne} heard the day they came out` : ""}`}
                      </Text>
                    }
                    value={delayText(fast.medianDays)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <TitleCard
              title="Hooks over the years"
              info={`${HOOKS_INFO}. The 3 strongest first hooks of each year, comebacks left out`}
              className={s.card}>
              {hooks === null ? (
                <LoadingList rows={3} />
              ) : hooks.length === 0 ? (
                <Text size="normal" greyed>
                  No song has hooked you yet
                </Text>
              ) : (
                <div className={s.hookYears}>
                  {hooks.map(({ year, hooks: ofYear }) => (
                    <section key={year}>
                      <Text element="h4" size="normal">
                        {year}
                      </Text>
                      <ol className={s.list}>
                        {ofYear.map((hook, i) => (
                          <HookRow
                            key={hook.id}
                            hook={{ ...hook, kind: "first" }}
                            place={i + 1}
                          />
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
              )}
            </TitleCard>
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
