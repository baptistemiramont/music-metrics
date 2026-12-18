import { Grid } from "@mui/material";
import InlineArtist from "../../components/InlineArtist";
import { LoadingList } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Eras } from "../../services/apis/journey";
import { eraDates } from "../ArtistStats/OverTime/texts";
import { formatShare } from "../Habits/texts";
import Row from "../Recap/Row";
import { capitalized, NO_ARTIST_ERA } from "./texts";
import s from "./index.module.css";

const LIST = { xs: 12, lg: 6 };
// The rows shown while the eras load
const LOADING = 3;

interface EraListsProps {
  // Null while they load
  eras: Eras | null;
  colors: Map<string, string>;
}

// The colour of the era on the strip, before its name
const Swatch = ({ color }: { color: string | undefined }) => (
  <span className={s.swatch} style={{ background: color }} />
);

// The eras of the artists and of the genres, the latest first
export default function EraLists({ eras, colors }: EraListsProps) {
  return (
    <>
      <Grid size={LIST}>
        <TitleCard
          title="Artist eras"
          info="The artists who led your listening for 3 months or more, the latest first, with their share of your listening during the era"
          className={s.card}>
          {eras === null ? (
            <LoadingList rows={LOADING} />
          ) : eras.artists.length === 0 ? (
            <Text size="normal" greyed>
              {NO_ARTIST_ERA}
            </Text>
          ) : (
            <ol className={s.list}>
              {[...eras.artists].reverse().map((era, i) => (
                <Row
                  key={`${era.artist.id}-${era.from}`}
                  place={i + 1}
                  images={era.artist.images}
                  round
                  name={
                    <div className={s.named}>
                      <Swatch color={colors.get(era.artist.id)} />
                      <InlineArtist
                        artist={era.artist}
                        size="normal"
                        element="div"
                      />
                    </div>
                  }
                  detail={
                    <Text size="small" greyed element="div">
                      {`${capitalized(eraDates(era, eras.today))}${era.song ? `, mostly ${era.song.track.name}` : ""}`}
                    </Text>
                  }
                  value={formatShare(era.plays, era.total)}
                />
              ))}
            </ol>
          )}
        </TitleCard>
      </Grid>
      <Grid size={LIST}>
        <TitleCard
          title="Genre eras"
          info="The genres that led your listening for 3 months or more, the latest first, with their share of your listening during the era. A listen counts for the genre most voted for its main artist"
          className={s.card}>
          {eras === null ? (
            <LoadingList rows={LOADING} />
          ) : eras.genres.length === 0 ? (
            <Text size="normal" greyed>
              No genre has led your listening for 3 months or more yet
            </Text>
          ) : (
            <ol className={s.list}>
              {[...eras.genres].reverse().map((era, i) => (
                <Row
                  key={`${era.genre}-${era.from}`}
                  place={i + 1}
                  cover={false}
                  name={
                    <div className={s.named}>
                      <Swatch color={colors.get(era.genre)} />
                      <Text size="normal" element="div">
                        {era.genre}
                      </Text>
                    </div>
                  }
                  detail={
                    <Text size="small" greyed element="div">
                      {[
                        capitalized(eraDates(era, eras.today)),
                        ...era.artists.map(({ name }) => name),
                      ].join(", ")}
                    </Text>
                  }
                  value={formatShare(era.plays, era.total)}
                />
              ))}
            </ol>
          )}
        </TitleCard>
      </Grid>
    </>
  );
}
