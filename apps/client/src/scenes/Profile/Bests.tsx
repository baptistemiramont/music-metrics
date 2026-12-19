import { Skeleton } from "@mui/material";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { sharedTexts } from "../../services/sharedTexts";
import { Measure } from "../../services/timeline";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import { texts } from "./texts";
import s from "./index.module.css";

interface BestsProps {
  start: Date;
  end: Date;
  measure: Measure;
}

// The artist, the song and the album listened to the most over the whole
// history, each opening its page
export default function Bests({ start, end, measure }: BestsProps) {
  const artists = useAPI(api.getBestArtists, start, end, 1, 0);
  const songs = useAPI(api.getBestSongs, start, end, 1, 0);
  const albums = useAPI(api.getBestAlbums, start, end, 1, 0);
  const t = texts();
  const shared = sharedTexts();

  const bests = [
    { kind: "artists" as const, label: shared.artist, best: artists?.[0] },
    { kind: "songs" as const, label: shared.song, best: songs?.[0] },
    { kind: "albums" as const, label: shared.album, best: albums?.[0] },
  ];

  return (
    <TitleCard title={t.bests} className={s.card}>
      {!artists || !songs || !albums ? (
        <div className={s.bests}>
          {bests.map(({ kind }) => (
            <Skeleton key={kind} height={48} />
          ))}
        </div>
      ) : bests.every(({ best }) => !best) ? (
        <Text size="normal" greyed>
          {t.empty}
        </Text>
      ) : (
        <ul className={s.bests}>
          {bests.map(({ kind, label, best }) => {
            if (!best) {
              return null;
            }
            const { name, detail, images, round } = itemOf(kind, best);
            return (
              <Row
                key={kind}
                images={images}
                round={round}
                name={
                  <>
                    <Text size="small" greyed element="div">
                      {label}
                    </Text>
                    {name}
                  </>
                }
                detail={detail}
                value={rankedValue(measure, best.count, best.duration_ms)}
              />
            );
          })}
        </ul>
      )}
    </TitleCard>
  );
}
