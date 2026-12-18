import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Recap } from "../../services/apis/recap";
import Row from "./Row";
import { rankedValue } from "./texts";
import { Movement } from "./Top";
import s from "./index.module.css";

interface GenresProps {
  recap: Recap;
  compared: boolean;
}

// The best genres of the recap, from the main artist of each listen
export default function Genres({ recap, compared }: GenresProps) {
  const { tops, knownGenreShare, rankedBy } = recap;
  const genres = tops.genres;

  return (
    <TitleCard
      title="Top genres"
      className={s.card}
      info={
        knownGenreShare === undefined
          ? undefined
          : `The genres of the main artist of each listen, known for ${Math.round(knownGenreShare * 100)}% of the listens`
      }>
      {!genres ? (
        <Text size="normal" greyed>
          Count this recap again to see its genres
        </Text>
      ) : genres.length === 0 ? (
        <Text size="normal" greyed>
          No genre known yet
        </Text>
      ) : (
        <ol className={s.list}>
          {genres.map((genre) => (
            <Row
              key={genre.id}
              place={genre.rank}
              cover={false}
              name={<Text size="normal">{genre.id}</Text>}
              value={rankedValue(rankedBy, genre.count, genre.duration_ms)}
              movement={compared && <Movement item={genre} />}
            />
          ))}
        </ol>
      )}
    </TitleCard>
  );
}
