import { Skeleton } from "@mui/material";
import { Fragment } from "react";
import InlineArtist from "../../components/InlineArtist";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Genres } from "../../services/apis/taste";
import { formatPercent } from "../../services/numbers";
import { shareOf } from "../../services/taste";
import { Measure } from "../../services/timeline";
import Row from "../Recap/Row";
import { texts } from "./texts";
import s from "./index.module.css";

interface TopGenresProps {
  // Null while they load
  genres: Genres | null;
  measure: Measure;
  // The genres shown while they load
  shown: number;
}

// The best genres of the period, from the main artist of each listen, each
// with its share of the listens and its artists the most listened to
export default function TopGenres({ genres, measure, shown }: TopGenresProps) {
  const t = texts().topGenres;

  return (
    <TitleCard
      title={t.title}
      className={s.card}
      info={
        genres
          ? t.info(shareOf(genres.known, genres.listened, measure), measure)
          : undefined
      }>
      {genres === null ? (
        <ol className={s.list}>
          {Array.from({ length: shown }, (_, index) => (
            <Skeleton key={index} height={40} />
          ))}
        </ol>
      ) : genres.genres.length === 0 ? (
        <Text size="normal" greyed>
          {t.empty}
        </Text>
      ) : (
        <ol className={s.list}>
          {genres.genres.map((genre) => (
            <Row
              key={genre.genre}
              place={genre.rank}
              cover={false}
              name={<Text size="normal">{genre.genre}</Text>}
              detail={
                <Text size="small" greyed element="div">
                  {genre.artists.map(({ artist }, index) => (
                    <Fragment key={artist.id}>
                      {index > 0 && ", "}
                      <InlineArtist artist={artist} size="small" greyed />
                    </Fragment>
                  ))}
                </Text>
              }
              value={`${formatPercent(shareOf(genre, genres.listened, measure))}`}
            />
          ))}
        </ol>
      )}
    </TitleCard>
  );
}
