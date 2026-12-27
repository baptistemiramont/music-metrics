import { Button, Grid, Skeleton } from "@mui/material";
import { MenuBookOutlined, PodcastsOutlined } from "@mui/icons-material";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { SpokenKind, SpokenSummary } from "@music-metrics/contract";
import ExportRequest from "../../components/ExportRequest";
import Header from "../../components/Header";
import ListCard, { useList } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { DateFormatter } from "../../services/date";
import { useAPI, useIsGuest } from "../../services/hooks/hooks";
import { formatNumber } from "../../services/numbers";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { Moment } from "../Recap/Moments";
import Row from "../Recap/Row";
import { formatMinutes } from "../Recap/texts";
import { texts } from "./texts";
import s from "./index.module.css";

const NUMBER = { xs: 12, md: 4 };
const LIST = { xs: 12, lg: 6 };

// Where Spotify has no cover
const icons = {
  podcast: <PodcastsOutlined />,
  audiobook: <MenuBookOutlined />,
} satisfies Record<SpokenKind, React.ReactNode>;

const pageOf = {
  podcast: "podcasts",
  audiobook: "audiobooks",
} as const satisfies Record<SpokenKind, string>;

interface SpokenProps {
  kind: SpokenKind;
}

// The time, the titles and the episodes or chapters of the period
function Numbers({
  kind,
  summary,
}: SpokenProps & { summary: SpokenSummary | null }) {
  const t = texts();
  if (!summary) {
    return [t.time, t.titles[kind], t.parts[kind]].map((title) => (
      <Grid key={title} size={NUMBER}>
        <TitleCard title={title} className={s.card}>
          <Skeleton width={140} height={44} />
          <Skeleton width={180} />
        </TitleCard>
      </Grid>
    ));
  }
  return (
    <>
      <Grid size={NUMBER}>
        <Moment
          title={t.time}
          value={formatMinutes(summary.durationMs)}
          legend={
            summary.lastPlayedAt &&
            t.until(DateFormatter.listenedAt(new Date(summary.lastPlayedAt)))
          }
        />
      </Grid>
      <Grid size={NUMBER}>
        <Moment
          title={t.titles[kind]}
          value={formatNumber(summary.titles)}
          legend={t.titlesLegend}
        />
      </Grid>
      <Grid size={NUMBER}>
        <Moment
          title={t.parts[kind]}
          value={formatNumber(summary.parts)}
          legend={t.partsLegend}
        />
      </Grid>
    </>
  );
}

// In place of the lists of a period without any, the way to the imports that
// bring them. A guest can import nothing.
function NothingPlayed({ kind, never }: SpokenProps & { never: boolean }) {
  const isGuest = useIsGuest();
  const t = texts();
  return (
    <TitleCard title={never ? t.never[kind] : t.empty[kind]}>
      {!isGuest && (
        <>
          <Text className={s.explain} size="normal">
            {t.explain}
          </Text>
          <Button component={Link} to="/settings/account" variant="contained">
            {t.import}
          </Button>
          <ExportRequest />
        </>
      )}
    </TitleCard>
  );
}

// The titles the longest played and the last plays of the period
function Lists({ kind }: SpokenProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const titles = useList(
    api.getSpokenTitles,
    kind,
    interval.start,
    interval.end,
  );
  const plays = useList(api.getSpokenPlays, kind, interval.start, interval.end);
  const t = texts();
  return (
    <>
      <Grid size={LIST}>
        <ListCard
          title={t.top[kind]}
          info={t.topInfo}
          empty={t.empty[kind]}
          state={titles}
          row={({ name, images, durationMs, parts }, place) => (
            <Row
              key={name}
              place={place}
              images={images}
              icon={icons[kind]}
              name={
                <Text title={name} size="normal" element="div">
                  {name}
                </Text>
              }
              detail={
                <Text size="small" greyed element="div">
                  {t.countOfParts[kind](parts)}
                </Text>
              }
              value={formatMinutes(durationMs)}
            />
          )}
        />
      </Grid>
      <Grid size={LIST}>
        <ListCard
          title={t.plays}
          empty={t.empty[kind]}
          state={plays}
          row={({ _id, title, part, images, playedAt, playedMs }) => (
            <Row
              key={_id}
              images={images}
              icon={icons[kind]}
              name={
                <Text title={part} size="normal" element="div">
                  {part}
                </Text>
              }
              detail={
                <Text title={title} size="small" greyed element="div">
                  {DateFormatter.listenedAt(new Date(playedAt))}, {title}
                </Text>
              }
              value={formatMinutes(playedMs)}
            />
          )}
        />
      </Grid>
    </>
  );
}

// The podcasts or the audiobooks of the period, apart from the music: only
// the imports bring them
export default function Spoken({ kind }: SpokenProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const summary = useAPI(
    api.getSpokenSummary,
    kind,
    interval.start,
    interval.end,
  );
  // No import brought any yet
  const never = summary?.lastPlayedAt === null;

  return (
    <div>
      <Header
        title={sharedTexts().pages[pageOf[kind]]}
        subtitle={texts().subtitle[kind]}
      />
      <div className={s.content}>
        <Grid container spacing={2}>
          {!never && <Numbers kind={kind} summary={summary} />}
          {summary?.titles === 0 ? (
            <Grid size={12}>
              <NothingPlayed kind={kind} never={never} />
            </Grid>
          ) : (
            <Lists kind={kind} />
          )}
        </Grid>
      </div>
    </div>
  );
}
