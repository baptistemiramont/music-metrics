import { CircularProgress, Grid } from "@mui/material";
import { TimelapseOutlined } from "@mui/icons-material";
import { AlbumStatsResponse } from "@music-metrics/contract";
import Header from "../../components/Header";
import HistoryLink from "../../components/HistoryLink";
import { historyPath } from "../../services/itemHistory";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import InlineArtist from "../../components/InlineArtist";
import IdealImage from "../../components/IdealImage";
import FirstAndLast from "../ArtistStats/FirstAndLast";
import OverTime from "../ArtistStats/OverTime";
import { albumStory } from "../ArtistStats/OverTime/story";
import InlineTrack from "../../components/InlineTrack";
import TitleCard from "../../components/TitleCard";
import Text from "../../components/Text";
import ImageTwoLines from "../../components/ImageTwoLines";
import { formatListensOnAlbum } from "../../services/numbers";
import { msToDuration } from "../../services/stats";
import s from "./index.module.css";
import InlineAlbum from "../../components/InlineAlbum";
import ItemRank from "../../components/ItemRank";
import { sharedTexts } from "../../services/sharedTexts";
import { texts } from "./texts";

interface AlbumStatsProps {
  albumId: string;
  stats: AlbumStatsResponse;
}

export default function AlbumStats({ albumId, stats }: AlbumStatsProps) {
  const result = useAPI(api.getAlbumTimeline, albumId);

  if (!stats) {
    return <CircularProgress />;
  }

  const neverListened = result !== null && "code" in result;
  const timeline = result && !("code" in result) ? result : null;

  const t = texts().albumStats;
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
        right={<HistoryLink item="album" id={albumId} />}
        title={stats.album.name}
        subtitle={stats.artists.map((artist, k) => (
          <>
            <InlineArtist size="normal" artist={artist} key={artist.id} />
            {k < stats.artists.length - 1 && ", "}
          </>
        ))}
        hideInterval
      />
      <div className={s.content}>
        <div className={s.header}>
          <ItemRank
            id={stats.album.id}
            getRank={api.getAlbumRank}
            getItems={api.getAlbums}
            loadingLabel={t.rankLoading}
            renderItem={(album) => (
              <InlineAlbum size="normal" album={album!} noStyle />
            )}
          />
        </div>
        {!neverListened && (
          <OverTime
            timeline={timeline}
            storyOf={albumStory}
            historyOf={(month) => historyPath("album", albumId, month)}
          />
        )}
        <Grid
          container
          sx={{ justifyContent: "flex-start", alignItems: "flex-start" }}
          spacing={2}
          style={{ marginTop: 0 }}>
          <Grid
            container
            size={{ xs: 12, lg: 6 }}
            sx={{ justifyContent: "flex-start", alignItems: "flex-start" }}
            spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TitleCard title={t.context} contentClassName={s.context}>
                <div className={s.artists}>
                  {stats.artists.map((artist) => (
                    <ImageTwoLines
                      key={artist.id}
                      image={<IdealImage images={artist.images} size={48} />}
                      first={<InlineArtist size="normal" artist={artist} />}
                      second={shared.artist}
                    />
                  ))}
                </div>
                <ImageTwoLines
                  image={<TimelapseOutlined color="primary" fontSize="large" />}
                  first={t.duration(
                    msToDuration(
                      stats.tracks.reduce(
                        (acc, { track }) => track.duration_ms + acc,
                        0,
                      ),
                    ),
                    stats.tracks.length,
                  )}
                  second={t.totalDuration}
                />
              </TitleCard>
            </Grid>
            {stats.firstLast && (
              <Grid size={{ xs: 12 }}>
                <FirstAndLast
                  firstImages={stats.album.images}
                  lastImages={stats.album.images}
                  firstDate={new Date(stats.firstLast.first.played_at)}
                  lastDate={new Date(stats.firstLast.last.played_at)}
                  firstElement={
                    <InlineTrack
                      size="normal"
                      track={stats.firstLast.first.track}
                    />
                  }
                  lastElement={
                    <InlineTrack
                      size="normal"
                      track={stats.firstLast.last.track}
                    />
                  }
                />
              </Grid>
            )}
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <TitleCard title={t.mostListened}>
              {stats.tracks.map(({ track, count, fromAlbum }, k) => (
                <div key={track.id} className={s.ml}>
                  <Text element="strong" size="big" className={s.mlrank}>
                    #{k + 1}
                  </Text>
                  <ImageTwoLines
                    image={
                      <IdealImage
                        className={s.cardimg}
                        images={stats.album.images}
                        size={48}
                        alt={t.cover}
                      />
                    }
                    first={<InlineTrack size="normal" track={track} />}
                    second={
                      <span className={s.mllistens}>
                        {formatListensOnAlbum(count, fromAlbum).map(
                          (part, i, all) => (
                            <span key={part}>
                              {i < all.length - 1 ? `${part},` : part}
                            </span>
                          ),
                        )}
                      </span>
                    }
                  />
                </div>
              ))}
            </TitleCard>
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
