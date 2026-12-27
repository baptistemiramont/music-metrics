import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Grid, MenuItem, Select } from "@mui/material";
import { IosShare, Refresh } from "@mui/icons-material";
import {
  Recap as RecapData,
  RecapAnswer,
  RecapTotals,
  SPOKEN_KINDS,
  Timesplit,
} from "@music-metrics/contract";
import Header from "../../components/Header";
import KeyNumber from "../../components/ImplementedCards/KeyNumber";
import Loader from "../../components/Loader";
import LoadingButton from "../../components/LoadingButton";
import RetryButton from "../../components/RetryButton";
import SongsToPlaylist from "../../components/SongsToPlaylist";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import { DateFormatter } from "../../services/date";
import { useIsGuest, usePageAPI } from "../../services/hooks/hooks";
import { useNavigate } from "../../services/hooks/useNavigate";
import { formatNumber } from "../../services/numbers";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { setDataInterval } from "../../services/redux/modules/user/reducer";
import { intervalDetailToRedux } from "../../services/redux/modules/user/utils";
import { useAppDispatch } from "../../services/redux/tools";
import { sharedTexts } from "../../services/sharedTexts";
import { msToMinutes } from "../../services/stats";
import DiveRow from "../Discoveries/DiveRow";
import ReleaseRow from "../Discoveries/ReleaseRow";
import { texts as cardTexts } from "../../components/ImplementedCards/texts";
import { texts as discoveriesTexts } from "../Discoveries/texts";
import { HookRow } from "../Habits/Hooks";
import { texts as habitsTexts } from "../Habits/texts";
import { pageOf } from "../Spoken/kinds";
import Discoveries from "./Discoveries";
import Genres from "./Genres";
import Letter from "./Letter";
import Moments from "./Moments";
import Months from "./Months";
import RecapList from "./RecapList";
import { renderRecapImage, shareRecapImage } from "./recapImage";
import SpokenTop from "./SpokenTop";
import { imageOf, recapRange, texts } from "./texts";
import Top from "./Top";
import s from "./index.module.css";

interface PageProps {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

// The page of a recap, or of what stands in its place
function Page({ title, subtitle, right, children }: PageProps) {
  const shownTitle = title ?? sharedTexts().pages.recap;

  return (
    <div>
      <Header
        title={shownTitle}
        tinyTitle={shownTitle}
        subtitle={subtitle ?? texts().page.yearly}
        right={right}
        hideInterval
      />
      <div className={s.content}>{children}</div>
    </div>
  );
}

export default function Recap() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isGuest = useIsGuest();
  const [query, setQuery] = useSearchParams();
  const asked = Number(query.get("year")) || undefined;
  const { data, failure } = usePageAPI(api.getRecap, asked);
  // The recap counted again, over the one read, until another one is asked
  const [countedAgain, setCountedAgain] = useState<{
    asked: number | undefined;
    answer: RecapAnswer;
  } | null>(null);
  const answer =
    countedAgain && countedAgain.asked === asked ? countedAgain.answer : data;
  const [generating, setGenerating] = useState(false);
  const [sharing, setSharing] = useState(false);
  const t = texts().page;
  const cards = cardTexts();

  function chooseYear(year: number) {
    query.set("year", String(year));
    setQuery(query);
  }

  // The tops of the app, over the recap year
  function seeAll(recap: RecapData, link: string) {
    dispatch(
      setDataInterval(
        intervalDetailToRedux({
          type: "custom",
          name: "custom",
          interval: {
            start: new Date(recap.start),
            end: new Date(recap.end),
            timesplit: Timesplit.month,
          },
        }),
      ),
    );
    navigate(link);
  }

  async function generate(year: number) {
    setGenerating(true);
    try {
      const { data: again } = await api.generateRecap(year);
      setCountedAgain({ asked, answer: again });
      dispatch(
        alertMessage({ level: "success", message: t.countedAgain(year) }),
      );
    } catch {
      dispatch(
        alertMessage({ level: "error", message: t.notCountedAgain(year) }),
      );
    } finally {
      setGenerating(false);
    }
  }

  async function share(year: number, recap: RecapData) {
    setSharing(true);
    try {
      const blob = await renderRecapImage(imageOf(year, recap));
      await shareRecapImage(blob, year);
    } catch {
      dispatch(alertMessage({ level: "error", message: t.noImage }));
    } finally {
      setSharing(false);
    }
  }

  if (failure && !answer) {
    return (
      <Page>
        <Text element="div" size="normal">
          {failure.missing ? t.missing : t.unreadable}
        </Text>
        {!failure.missing && <RetryButton />}
      </Page>
    );
  }

  if (!answer) {
    return (
      <Page>
        <Loader text={t.loading} />
      </Page>
    );
  }

  if (answer.recap === null) {
    return (
      <Page>
        <Text size="normal">{t.underWay(answer.underWay)}</Text>
      </Page>
    );
  }

  const { year, years, generatedAt, recap } = answer;
  const { totals, previous, tops, hooks, deepDives, releases } = recap;
  const discoveryTexts = discoveriesTexts();
  const listened = totals.listens > 0;
  // A number beside the one of the recap before, when there is one
  const previousValue = (pick: (counted: RecapTotals) => number) =>
    previous ? { value: pick(previous), unit: "recap" } : undefined;

  const toPlaylist = (title: string, songs: { id: string }[]) => (
    <SongsToPlaylist name={`${title}, ${t.title(year)}`} songs={() => songs} />
  );

  // On a row of their own: side by side, or alone over its whole width
  const spokenTops = (
    <Grid container size={12} spacing={2}>
      {SPOKEN_KINDS.map((kind) => {
        const spoken = recap.spoken?.[kind];
        return (
          !!spoken?.top.length && (
            <Grid key={kind} size={{ xs: 12, md: "grow" }}>
              <SpokenTop
                kind={kind}
                spoken={spoken}
                onSeeAll={() => seeAll(recap, `/${pageOf[kind]}`)}
              />
            </Grid>
          )
        );
      })}
    </Grid>
  );
  // A recap counted again, or another one, starts folded
  const foldKey = `${year} ${generatedAt}`;

  return (
    <Page
      title={t.title(year)}
      subtitle={recapRange(year)}
      right={
        <div className={s.actions}>
          {years.length > 1 && (
            <Select
              size="small"
              value={year}
              onChange={(event) => chooseYear(Number(event.target.value))}>
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          )}
          {listened && (
            <LoadingButton
              loading={sharing}
              variant="contained"
              startIcon={<IosShare />}
              onClick={() => share(year, recap)}>
              {t.share}
            </LoadingButton>
          )}
        </div>
      }>
      <div className={s.generated}>
        <Text size="small" greyed>
          {t.countedOn(DateFormatter.toDayMonthYear(new Date(generatedAt)))}
        </Text>
        {!isGuest && (
          <LoadingButton
            loading={generating}
            size="small"
            startIcon={<Refresh />}
            onClick={() => generate(year)}>
            {t.countAgain}
          </LoadingButton>
        )}
      </div>
      {!listened ? (
        <>
          <Text size="normal">{t.nothing}</Text>
          <Grid key={foldKey} container spacing={2} sx={{ marginTop: 2 }}>
            {spokenTops}
          </Grid>
        </>
      ) : (
        <Grid
          key={foldKey}
          container
          spacing={2}
          sx={{ alignItems: "stretch" }}>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              vivid
              title={cards.songsListened.title}
              value={totals.listens}
              previous={previousValue((counted) => counted.listens)}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title={(ms) => cards.timeListened.title(msToMinutes(ms))}
              value={totals.durationMs}
              previous={previousValue((counted) => counted.durationMs)}
              format={(ms) => formatNumber(msToMinutes(ms))}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title={cards.artistsListened.title}
              value={totals.artists}
              previous={previousValue((counted) => counted.artists)}
              legend={t.new(totals.newArtists)}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title={cards.differentSongs.title}
              value={totals.songs}
              previous={previousValue((counted) => counted.songs)}
              legend={t.new(totals.newSongs)}
            />
          </Grid>
          {(["songs", "artists", "albums"] as const).map((kind) => (
            <Grid key={kind} size={{ xs: 12, md: 6, lg: 4 }}>
              <Top
                kind={kind}
                items={tops[kind]}
                left={recap.leftTops?.[kind] ?? []}
                rankedBy={recap.rankedBy}
                compared={!!previous}
                onSeeAll={() => seeAll(recap, `/top/${kind}`)}
                actions={
                  kind === "songs" &&
                  toPlaylist(sharedTexts().pages.topSongs, tops.songs)
                }
              />
            </Grid>
          ))}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Months months={recap.months} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }} className={s.moments}>
            <Moments recap={recap} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Genres recap={recap} compared={!!previous} />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <Discoveries
              kind="songs"
              items={recap.discoveries.songs}
              actions={toPlaylist(
                texts().discoveries.songs,
                recap.discoveries.songs,
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <Discoveries kind="artists" items={recap.discoveries.artists} />
          </Grid>
          {hooks && (
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <RecapList
                title={habitsTexts().hooks.title}
                info={discoveryTexts.hooked.info(habitsTexts().hooks.info)}
                empty={texts().hooks.empty}
                items={hooks}
                actions={toPlaylist(habitsTexts().hooks.title, hooks)}
                row={(hook, place) => (
                  <HookRow key={hook.id} hook={hook} place={place} />
                )}
              />
            </Grid>
          )}
          {deepDives && (
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <RecapList
                title={discoveryTexts.dives.title}
                info={discoveryTexts.dives.info}
                empty={texts().dives.empty}
                items={deepDives}
                row={(dive, place) => (
                  <DiveRow key={dive.id} dive={dive} place={place} />
                )}
              />
            </Grid>
          )}
          {releases && (
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <RecapList
                title={texts().releases.title}
                info={texts().releases.info}
                empty={texts().releases.empty}
                items={releases}
                row={(release, place) => (
                  <ReleaseRow
                    key={release.id}
                    release={release}
                    place={place}
                    rankedBy={recap.rankedBy}
                  />
                )}
              />
            </Grid>
          )}
          {spokenTops}
          <Grid size={12}>
            <Letter year={year} recap={recap} />
          </Grid>
        </Grid>
      )}
    </Page>
  );
}
