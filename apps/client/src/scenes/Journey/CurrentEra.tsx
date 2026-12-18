import { Skeleton } from "@mui/material";
import IdealImage from "../../components/IdealImage";
import InlineArtist from "../../components/InlineArtist";
import InlineTrack from "../../components/InlineTrack";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Eras } from "../../services/apis/journey";
import { isOngoing } from "../../services/timeline";
import { eraDates } from "../ArtistStats/OverTime/texts";
import { formatShare } from "../Habits/texts";
import { capitalized, texts } from "./texts";
import s from "./index.module.css";

interface CurrentEraProps {
  // Null while they load
  eras: Eras | null;
}

// The latest artist era, the one going on if there is one
export default function CurrentEra({ eras }: CurrentEraProps) {
  const latest = eras?.artists.at(-1);
  const ongoing = eras && latest && isOngoing(latest, eras.today);
  const t = texts();
  return (
    <TitleCard
      title={ongoing || !latest ? t.currentEra.ongoing : t.currentEra.latest}
      className={s.card}>
      {eras === null ? (
        <div className={s.lead}>
          <Skeleton variant="circular" width={96} height={96} />
          <Skeleton width={160} height={60} />
        </div>
      ) : !latest ? (
        <Text size="normal" greyed>
          {t.artistEras.empty}
        </Text>
      ) : (
        <div className={s.lead}>
          <div className={s.face}>
            <IdealImage images={latest.artist.images} size={96} />
          </div>
          <div className={s.leadText}>
            <InlineArtist artist={latest.artist} size="huge" element="div" />
            <Text size="normal" greyed element="div">
              {t.currentEra.detail(
                capitalized(eraDates(latest, eras.today)),
                formatShare(latest.plays, latest.total),
              )}
            </Text>
            {latest.song && (
              <Text size="normal" greyed element="div">
                {t.currentEra.mostly}
                <InlineTrack
                  track={latest.song.track}
                  size="normal"
                  element="span"
                />
              </Text>
            )}
          </div>
        </div>
      )}
    </TitleCard>
  );
}
