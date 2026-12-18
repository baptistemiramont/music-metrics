import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Grid, MenuItem, Select } from "@mui/material";
import { IosShare, Refresh } from "@mui/icons-material";
import Header from "../../components/Header";
import KeyNumber from "../../components/ImplementedCards/KeyNumber";
import Loader from "../../components/Loader";
import LoadingButton from "../../components/LoadingButton";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import {
  Recap as RecapData,
  RecapAnswer,
  RecapTotals,
} from "../../services/apis/recap";
import { DateFormatter } from "../../services/date";
import { useIsGuest } from "../../services/hooks/hooks";
import { useNavigate } from "../../services/hooks/useNavigate";
import { formatNumber } from "../../services/numbers";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { setDataInterval } from "../../services/redux/modules/user/reducer";
import { intervalDetailToRedux } from "../../services/redux/modules/user/utils";
import { useAppDispatch } from "../../services/redux/tools";
import { msToMinutes } from "../../services/stats";
import { Timesplit } from "../../services/types";
import Discoveries from "./Discoveries";
import Genres from "./Genres";
import Moments from "./Moments";
import Months from "./Months";
import { renderRecapImage, shareRecapImage } from "./recapImage";
import { imageOf, recapRange } from "./texts";
import Top from "./Top";
import s from "./index.module.css";

interface PageProps {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

// The page of a recap, or of what stands in its place
function Page({
  title = "Recap",
  subtitle = "Your listening from 1 December to 30 November",
  right,
  children,
}: PageProps) {
  return (
    <div>
      <Header
        title={title}
        tinyTitle={title}
        subtitle={subtitle}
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
  // What the server answered for the recap year asked, until another one is
  const [loaded, setLoaded] = useState<{
    asked: number | undefined;
    answer?: RecapAnswer;
    failed?: boolean;
  } | null>(null);
  const shown = loaded?.asked === asked ? loaded : null;
  const answer = shown?.answer ?? null;
  const failed = !!shown?.failed;
  const [generating, setGenerating] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let current = true;
    api
      .getRecap(asked)
      .then(({ data }) => current && setLoaded({ asked, answer: data }))
      .catch(() => current && setLoaded({ asked, failed: true }));
    return () => {
      current = false;
    };
  }, [asked]);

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
      const { data } = await api.generateRecap(year);
      setLoaded({ asked, answer: data });
      dispatch(
        alertMessage({
          level: "success",
          message: `Recap ${year} counted again`,
        }),
      );
    } catch {
      dispatch(
        alertMessage({
          level: "error",
          message: `Could not count the recap ${year} again`,
        }),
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
      dispatch(
        alertMessage({
          level: "error",
          message: "Could not make the image of the recap",
        }),
      );
    } finally {
      setSharing(false);
    }
  }

  if (failed) {
    return (
      <Page>
        <Text size="normal">This recap cannot be read.</Text>
      </Page>
    );
  }

  if (!answer) {
    return (
      <Page>
        <Loader text="Loading your recap, counting it the first time can take a bit of time" />
      </Page>
    );
  }

  if (answer.recap === null) {
    return (
      <Page>
        <Text size="normal">
          Your first recap opens on 1 December {answer.underWay}, once a whole
          recap year of listening is over.
        </Text>
      </Page>
    );
  }

  const { year, years, generatedAt, recap } = answer;
  const { totals, previous, tops } = recap;
  const listened = totals.listens > 0;
  // A number beside the one of the recap before, when there is one
  const previousValue = (pick: (counted: RecapTotals) => number) =>
    previous ? { value: pick(previous), unit: "recap" } : undefined;

  return (
    <Page
      title={`Recap ${year}`}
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
              Share image
            </LoadingButton>
          )}
        </div>
      }>
      <div className={s.generated}>
        <Text size="small" greyed>
          Counted on {DateFormatter.toDayMonthYear(new Date(generatedAt))}, with
          the listens known then
        </Text>
        {!isGuest && (
          <LoadingButton
            loading={generating}
            size="small"
            startIcon={<Refresh />}
            onClick={() => generate(year)}>
            Count again
          </LoadingButton>
        )}
      </div>
      {!listened ? (
        <Text size="normal">Nothing was listened to in this recap year.</Text>
      ) : (
        <Grid container spacing={2} sx={{ alignItems: "stretch" }}>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              vivid
              title="Songs listened"
              value={totals.listens}
              previous={previousValue((counted) => counted.listens)}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title="Time listened"
              value={totals.durationMs}
              previous={previousValue((counted) => counted.durationMs)}
              format={(ms) => formatNumber(msToMinutes(ms))}
              legend="minutes"
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title="Artists listened"
              value={totals.artists}
              previous={previousValue((counted) => counted.artists)}
              legend={`${formatNumber(totals.newArtists)} new`}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KeyNumber
              title="Different songs"
              value={totals.songs}
              previous={previousValue((counted) => counted.songs)}
              legend={`${formatNumber(totals.newSongs)} new`}
            />
          </Grid>
          {(["songs", "artists", "albums"] as const).map((kind) => (
            <Grid key={kind} size={{ xs: 12, md: 6, lg: 4 }}>
              <Top
                kind={kind}
                items={tops[kind]}
                rankedBy={recap.rankedBy}
                compared={!!previous}
                onSeeAll={() => seeAll(recap, `/top/${kind}`)}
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
            <Discoveries kind="songs" items={recap.discoveries.songs} />
          </Grid>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <Discoveries kind="artists" items={recap.discoveries.artists} />
          </Grid>
        </Grid>
      )}
    </Page>
  );
}
