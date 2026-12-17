import { CircularProgress, Grid } from "@mui/material";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import KeyNumber from "../../components/ImplementedCards/KeyNumber";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { ArtistStatsResponse } from "../../services/apis/artists";
import { useAPI } from "../../services/hooks/hooks";
import { formatNumber } from "../../services/numbers";
import Text from "../../components/Text";
import InlineTrack from "../../components/InlineTrack";
import {
  selectBannedArtist,
  selectBlacklistedArtist,
} from "../../services/redux/modules/user/selector";
import BlockedTag from "../../components/BlockedTag";
import IdealImage from "../../components/IdealImage";
import ImageTwoLines from "../../components/ImageTwoLines";
import InlineAlbum from "../../components/InlineAlbum";
import ArtistContextMenu from "./ArtistContextMenu";
import FirstAndLast from "./FirstAndLast";
import InlineArtist from "../../components/InlineArtist";
import ItemRank from "../../components/ItemRank";
import OverTime from "./OverTime";
import { erasText } from "./OverTime/texts";
import s from "./index.module.css";
import { MostListenedTracksContextMenuButton } from "./mostListenedTracksContextMenuButton/mostListenedTracksContextMenuButton";

interface ArtistStatsProps {
  artistId: string;
  stats: ArtistStatsResponse;
}

export default function ArtistStats({ artistId, stats }: ArtistStatsProps) {
  const blacklisted = useSelector(selectBlacklistedArtist(artistId));
  const banned = useSelector(selectBannedArtist(artistId));
  const result = useAPI(api.getArtistTimeline, artistId);

  if (!stats) {
    return <CircularProgress />;
  }

  const neverListened = result !== null && "code" in result;
  const timeline = result && !("code" in result) ? result : null;
  const eras = timeline ? erasText(timeline.eras, timeline.today) : "";

  return (
    <div>
      <Header
        left={
          <IdealImage
            className={s.headerimage}
            images={stats.artist.images}
            size={60}
            alt="Artist"
          />
        }
        right={
          <ArtistContextMenu
            artistId={stats.artist.id}
            artistName={stats.artist.name}
            blacklisted={blacklisted}
          />
        }
        title={
          <>
            {stats.artist.name}
            {banned && <BlockedTag />}
          </>
        }
        subtitle={[stats.artist.genres.join(", "), eras]
          .filter(Boolean)
          .join(" · ")}
        hideInterval
      />
      <div className={s.content}>
        <div className={s.header}>
          <ItemRank
            id={artistId}
            getRank={api.getArtistRank}
            getItems={api.getArtists}
            loadingLabel="Artist rank is loading"
            renderItem={(artist) => (
              <InlineArtist size="normal" artist={artist!} noStyle />
            )}
          />
        </div>
        {!neverListened && (
          <OverTime
            timeline={timeline}
            artistName={stats.artist.name}
            className={s.overtime}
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
            spacing={2}
            sx={{ justifyContent: "flex-start", alignItems: "flex-start" }}>
            <Grid size={{ xs: 12 }}>
              <KeyNumber
                title="Songs listened"
                value={stats.total.count}
                legend={
                  stats.total.featured > 0
                    ? `${formatNumber(stats.total.featured)} as featured`
                    : undefined
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FirstAndLast
                firstImages={stats.firstLast.first.track.album.images}
                lastImages={stats.firstLast.last.track.album.images}
                firstDate={new Date(stats.firstLast.first.played_at)}
                lastDate={new Date(stats.firstLast.last.played_at)}
                firstElement={
                  <InlineTrack
                    track={stats.firstLast.first.track}
                    size="normal"
                  />
                }
                lastElement={
                  <InlineTrack
                    track={stats.firstLast.last.track}
                    size="normal"
                  />
                }
              />
            </Grid>
          </Grid>
          <Grid container size={{ xs: 12, lg: 6 }} spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TitleCard
                title="Most listened tracks"
                right={
                  <MostListenedTracksContextMenuButton artistId={artistId} />
                }>
                {stats.mostListened.map((ml, k) => (
                  <div key={ml.track.id} className={s.ml}>
                    <Text element="strong" className={s.mlrank} size="big">
                      #{k + 1}
                    </Text>
                    <ImageTwoLines
                      image={
                        <IdealImage
                          className={s.cardimg}
                          images={ml.track.album.images}
                          size={48}
                          alt="album cover"
                        />
                      }
                      first={<InlineTrack track={ml.track} size="normal" />}
                      second={`${formatNumber(ml.count)} times`}
                    />
                  </div>
                ))}
              </TitleCard>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TitleCard title="Most listened albums">
                {stats.albumMostListened.map((ml, k) => (
                  <div key={ml.album.id} className={s.ml}>
                    <Text element="strong" className={s.mlrank} size="big">
                      #{k + 1}
                    </Text>
                    <ImageTwoLines
                      image={
                        <IdealImage
                          className={s.cardimg}
                          images={ml.album.images}
                          size={48}
                          alt="album cover"
                        />
                      }
                      first={<InlineAlbum album={ml.album} size="normal" />}
                      second={`${formatNumber(ml.count)} times`}
                    />
                  </div>
                ))}
              </TitleCard>
            </Grid>
          </Grid>
        </Grid>
      </div>
    </div>
  );
}
