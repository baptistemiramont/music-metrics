import { Skeleton } from "@mui/material";
import { Link } from "react-router-dom";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Eras } from "../../services/apis/journey";
import { monthNumber } from "../../services/timeline";
import { eraDates } from "../ArtistStats/OverTime/texts";
import s from "./index.module.css";

// The width of a month, past which the strip scrolls
const MONTH_PX = 6;

interface EraStripProps {
  // Null while they load
  eras: Eras | null;
  // The colour of each artist and genre
  colors: Map<string, string>;
}

// The eras of the artists and of the genres over the months of the whole
// history, a year under each January
export default function EraStrip({ eras, colors }: EraStripProps) {
  return (
    <TitleCard
      title="Eras"
      info="Stretches of 3 months or more when one artist, or one genre, clearly led your listening. A listen counts for each artist credited on its song, and for the genre most voted for its main artist"
      className={s.card}>
      {eras === null ? (
        <Skeleton height={96} />
      ) : eras.first === null || eras.last === null ? (
        <Text size="normal" greyed>
          No listen yet
        </Text>
      ) : (
        <Strip
          eras={eras}
          first={eras.first}
          last={eras.last}
          colors={colors}
        />
      )}
    </TitleCard>
  );
}

interface StripProps {
  eras: Eras;
  first: string;
  last: string;
  colors: Map<string, string>;
}

function Strip({ eras, first, last, colors }: StripProps) {
  const start = monthNumber(first);
  const months = monthNumber(last) - start + 1;
  const share = (n: number) => `${(100 * n) / months}%`;
  const place = ({ from, to }: { from: string; to: string }) => ({
    left: share(monthNumber(from) - start),
    width: share(monthNumber(to) - monthNumber(from) + 1),
  });
  const firstYear = Number(first.slice(0, 4));
  const years = Array.from(
    { length: Number(last.slice(0, 4)) - firstYear + 1 },
    (_, i) => firstYear + i,
  );

  return (
    <div className={s.stripScroll}>
      <div style={{ minWidth: 72 + months * MONTH_PX }}>
        <div className={s.lane}>
          <Text size="small" greyed>
            Artists
          </Text>
          <div className={s.track}>
            {eras.artists.map((era) => (
              <Link
                key={`${era.artist.id}-${era.from}`}
                to={`/artist/${era.artist.id}`}
                className={s.era}
                style={{ ...place(era), background: colors.get(era.artist.id) }}
                title={`${era.artist.name}, ${eraDates(era, eras.today)}`}
                aria-label={`${era.artist.name}, ${eraDates(era, eras.today)}`}
              />
            ))}
          </div>
        </div>
        <div className={s.lane}>
          <Text size="small" greyed>
            Genres
          </Text>
          <div className={s.track}>
            {eras.genres.map((era) => (
              <span
                key={`${era.genre}-${era.from}`}
                className={s.era}
                style={{ ...place(era), background: colors.get(era.genre) }}
                title={`${era.genre}, ${eraDates(era, eras.today)}`}
              />
            ))}
          </div>
        </div>
        <div className={s.years}>
          {years.map((year) => (
            <Text
              key={year}
              size="small"
              greyed
              className={s.year}
              style={{ left: share(Math.max(0, year * 12 - start)) }}>
              {year}
            </Text>
          ))}
        </div>
      </div>
    </div>
  );
}
