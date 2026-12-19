import { CircularProgress, Grid } from "@mui/material";
import Header from "../../components/Header";
import HistoryLink from "../../components/HistoryLink";
import { historyPath } from "../../services/itemHistory";
import KeyNumber from "../../components/ImplementedCards/KeyNumber";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { TrackStatsResponse } from "../../services/apis/tracks";
import { buildFromDateId } from "../../services/stats";
import Text from "../../components/Text";
import InlineArtist from "../../components/InlineArtist";
import ImageTwoLines from "../../components/ImageTwoLines";
import IdealImage from "../../components/IdealImage";
import InlineAlbum from "../../components/InlineAlbum";
import { DateFormatter } from "../../services/date";
import LocalTag from "../../components/LocalTag";
import FirstAndLast from "./FirstAndLast";
import InlineTrack from "../../components/InlineTrack";
import ItemRank from "../../components/ItemRank";
import { sharedTexts } from "../../services/sharedTexts";
import OverTime from "../ArtistStats/OverTime";
import { songStory } from "../ArtistStats/OverTime/story";
import { texts } from "./texts";
import s from "./index.module.css";

interface TrackStatsProps {
  trackId: string;
  stats: TrackStatsResponse;
}

export default function TrackStats({ trackId, stats }: TrackStatsProps) {
  const result = useAPI(api.getTrackTimeline, trackId);

  if (!stats) {
    return <CircularProgress />;
  }

  const neverListened = result !== null && "code" in result;
  const timeline = result && !("code" in result) ? result : null;

  const [bestPeriod, secondBestPeriod] = stats.bestPeriod;
  const t = texts().trackStats;
  const shared = sharedTexts();

  return (
    <div>
      <Header
        left={
          <IdealImage
            className={s.headerimage}
            images={stats.album.images}
            size={60}
            alt={shared.album}
          />
        }
        title={
          <>
            {stats.track.name}
            {stats.track.is_local && <LocalTag />}
          </>
        }
        right={<HistoryLink item="song" id={trackId} />}
        subtitle={<InlineArtist artist={stats.artist} size="normal" />}
        hideInterval
      />
      <div className={s.content}>
        <div className={s.header}>
          <ItemRank
            id={trackId}
            getRank={api.getTrackRank}
            getItems={api.getTrackDetails}
            loadingLabel={t.rankLoading}
            renderItem={(track) =>
              track ? <InlineTrack track={track} noStyle size="normal" /> : null
            }
          />
        </div>
        {!neverListened && (
          <OverTime
            timeline={timeline}
            storyOf={songStory}
            historyOf={(month) => historyPath("song", trackId, month)}
          />
        )}
        <Grid
          container
          spacing={2}
          sx={{ justifyContent: "flex-start", alignItems: "flex-start" }}
          style={{ marginTop: 0 }}>
          <Grid
            container
            size={{ xs: 12, lg: 6 }}
            sx={{ justifyContent: "flex-start", alignItems: "flex-start" }}
            spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TitleCard title={t.context} contentClassName={s.context}>
                <ImageTwoLines
                  image={<IdealImage images={stats.artist.images} size={48} />}
                  first={<InlineArtist artist={stats.artist} size="normal" />}
                  second={shared.artist}
                />
                <ImageTwoLines
                  image={<IdealImage images={stats.album.images} size={48} />}
                  first={<InlineAlbum album={stats.album} size="normal" />}
                  second={shared.album}
                />
              </TitleCard>
            </Grid>
            {/* The albums it was played from, when there are several */}
            {stats.listenedAlbums.length > 1 && (
              <Grid size={{ xs: 12 }}>
                <TitleCard title={t.listenedOn}>
                  {stats.listenedAlbums.map(({ album, count }) => (
                    <ImageTwoLines
                      className={s.recentitem}
                      key={album.id}
                      image={<IdealImage images={album.images} size={48} />}
                      first={<InlineAlbum album={album} size="normal" />}
                      second={t.times(count)}
                    />
                  ))}
                </TitleCard>
              </Grid>
            )}
            <Grid size={{ xs: 12 }}>
              <KeyNumber title={t.timesListened} value={stats.total.count} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FirstAndLast
                firstDate={new Date(stats.firstLast.first.played_at)}
                lastDate={new Date(stats.firstLast.last.played_at)}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TitleCard title={t.topMonths(stats.track.name)}>
                {bestPeriod && (
                  <div className={s.bestperiod}>
                    <Text element="strong" size="normal">
                      {DateFormatter.toMonthStringYear(
                        buildFromDateId(bestPeriod._id),
                      )}
                    </Text>
                    <Text size="normal">
                      {t.monthListens(
                        bestPeriod.count,
                        Math.floor((bestPeriod.count / bestPeriod.total) * 100),
                      )}
                    </Text>
                  </div>
                )}
                {secondBestPeriod && (
                  <div className={s.bestperiod}>
                    <Text element="strong" size="normal">
                      {DateFormatter.toMonthStringYear(
                        buildFromDateId(secondBestPeriod._id),
                      )}
                    </Text>
                    <Text size="normal">
                      {t.monthListens(
                        secondBestPeriod.count,
                        Math.floor(
                          (secondBestPeriod.count / secondBestPeriod.total) *
                            100,
                        ),
                      )}
                    </Text>
                  </div>
                )}
              </TitleCard>
            </Grid>
          </Grid>
          <Grid size={{ lg: 6, xs: 12 }}>
            <TitleCard title={t.recentlyPlayed}>
              {stats.recentHistory.map((info) => (
                <ImageTwoLines
                  className={s.recentitem}
                  key={info._id}
                  image={<IdealImage images={info.album.images} size={48} />}
                  first={<InlineAlbum album={info.album} size="normal" />}
                  second={DateFormatter.toMinuteHourDayMonthYear(
                    new Date(info.played_at),
                  )}
                />
              ))}
            </TitleCard>
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
