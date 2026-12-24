import { Grid, Tab, Tabs } from "@mui/material";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import Header from "../../components/Header";
import InlineArtist from "../../components/InlineArtist";
import ListCard, { LoadingList, useList } from "../../components/ListCard";
import SongsToPlaylist from "../../components/SongsToPlaylist";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { Eras, QuietFor } from "../../services/apis/journey";
import { useAPI } from "../../services/hooks/hooks";
import { selectStatMeasurement } from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { HookRow } from "../Habits/Hooks";
import { texts as habitsTexts } from "../Habits/texts";
import { formatDate, formatMonthInSentence } from "../../services/statsDays";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import CurrentEra from "./CurrentEra";
import EraLists from "./EraLists";
import EraStrip from "./EraStrip";
import { texts } from "./texts";
import s from "./index.module.css";

const LIST = { xs: 12, lg: 6 };
// The colours of the strip, given in turn
const SERIES = 8;

const QUIET: QuietFor[] = ["3m", "6m", "1y"];
const isQuietFor = (value: string | null): value is QuietFor =>
  QUIET.some((quiet) => quiet === value);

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
  const t = texts();
  const { pages, count } = sharedTexts();

  const quietTabs = (
    <Tabs
      value={since}
      onChange={(_, value: QuietFor) => {
        query.set("since", value);
        setQuery(query);
      }}
      textColor="secondary"
      className={s.tabs}>
      {QUIET.map((value) => (
        <Tab
          key={value}
          label={t.quiet[value]}
          value={value}
          className={s.tab}
        />
      ))}
    </Tabs>
  );
  const forgottenEmpty = t.forgottenEmpty(t.quiet[since]);

  return (
    <div>
      <Header
        title={pages.journey}
        tinyTitle={pages.journey}
        subtitle={t.subtitle}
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
              title={t.forgottenSongs.title}
              info={t.forgottenSongs.info}
              empty={forgottenEmpty}
              state={forgottenSongs}
              right={quietTabs}
              actions={
                <SongsToPlaylist
                  name={t.forgottenSongs.title}
                  songs={async () =>
                    (await api.getForgottenSongs(since)).data.items
                  }
                />
              }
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
                        {t.forgottenSongs.detail(
                          formatDate(song.lastHeardOn),
                          formatMonthInSentence(song.mostIn),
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
              title={t.forgottenArtists.title}
              info={t.forgottenArtists.info}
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
                        {t.forgottenArtists.detail(
                          formatDate(artist.lastHeardOn),
                          formatMonthInSentence(artist.mostIn),
                        )}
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
              title={t.songsAlwaysThere.title}
              info={t.songsAlwaysThere.info}
              empty={t.songsAlwaysThere.empty}
              state={songsAlwaysThere}
              actions={
                <SongsToPlaylist
                  name={t.songsAlwaysThere.title}
                  songs={async () =>
                    (await api.getSongsAlwaysThere()).data.items
                  }
                />
              }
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
                        {t.songsAlwaysThere.detail(
                          formatMonthInSentence(song.since),
                        )}
                      </Text>
                    }
                    value={count.months(song.months)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.artistsAlwaysThere.title}
              info={t.artistsAlwaysThere.info}
              empty={t.artistsAlwaysThere.empty}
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
                        {t.artistsAlwaysThere.detail(
                          formatMonthInSentence(artist.since),
                          artist.listens,
                        )}
                      </Text>
                    }
                    value={count.months(artist.months)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <ListCard
              title={t.fastest.title}
              info={t.fastest.info}
              empty={t.fastest.empty}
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
                        {t.fastest.detail(fast.releases, fast.dayOne)}
                      </Text>
                    }
                    value={t.fastest.delay(fast.medianDays)}
                  />
                );
              }}
            />
          </Grid>
          <Grid size={LIST}>
            <TitleCard
              title={t.hooks.title}
              info={t.hooks.info(habitsTexts().hooks.info)}
              className={s.card}>
              {hooks === null ? (
                <LoadingList rows={3} />
              ) : hooks.length === 0 ? (
                <Text size="normal" greyed>
                  {t.hooks.empty}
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
