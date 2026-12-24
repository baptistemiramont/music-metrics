import { Button } from "@mui/material";
import { ArrowDownward, ArrowUpward } from "@mui/icons-material";
import clsx from "clsx";
import { ShowAll, useShownList } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import {
  RankedBy,
  RecapLeftItem,
  RecapTopItem,
} from "../../services/apis/recap";
import { sharedTexts } from "../../services/sharedTexts";
import { FIRST } from "./RecapList";
import Row, { itemOf, Kind } from "./Row";
import { rankedValue, texts } from "./texts";
import s from "./index.module.css";

interface MovementProps {
  item: RecapTopItem;
}

// The places an item went up or down since the recap before
export function Movement({ item }: MovementProps) {
  const t = texts().top;
  if (item.previousRank === null) {
    return <span className={clsx(s.movement, s.new)}>{t.new}</span>;
  }
  const climbed = item.previousRank - item.rank;
  const title = t.before(item.previousRank);
  if (climbed === 0) {
    return (
      <span className={s.movement} title={title}>
        =
      </span>
    );
  }
  return (
    <span
      className={clsx(s.movement, climbed > 0 ? s.up : s.down)}
      title={title}>
      {climbed > 0 ? <ArrowUpward /> : <ArrowDownward />}
      {Math.abs(climbed)}
    </span>
  );
}

interface TopProps {
  kind: Kind;
  items: RecapTopItem[];
  // The items of the top 10 of the recap year before that left it
  left: RecapLeftItem[];
  rankedBy: RankedBy;
  compared: boolean;
  onSeeAll: () => void;
  // Under the top
  actions?: React.ReactNode;
}

// A top of the recap, the values as it ranks, whatever the account measures
// since: its first items, then all of them with those that left it
export default function Top({
  kind,
  items,
  left,
  rankedBy,
  compared,
  onSeeAll,
  actions,
}: TopProps) {
  const { pages } = sharedTexts();
  const t = texts().top;
  const state = useShownList(items, FIRST);
  const whole = state.all || items.length <= FIRST;
  const titles: Record<Kind, string> = {
    songs: pages.topSongs,
    artists: pages.topArtists,
    albums: pages.topAlbums,
  };

  return (
    <TitleCard
      title={titles[kind]}
      className={s.card}
      right={
        <Button size="small" onClick={onSeeAll}>
          {t.seeAll}
        </Button>
      }>
      <ol className={s.list}>
        {(state.list?.items ?? []).map((item) => (
          <Row
            key={item.id}
            place={item.rank}
            {...itemOf(kind, item)}
            value={rankedValue(rankedBy, item.count, item.duration_ms)}
            movement={compared && <Movement item={item} />}
          />
        ))}
      </ol>
      <ShowAll state={state} />
      {actions}
      {!whole && left.length > 0 && (
        <Text element="div" size="small" greyed className={s.leftTitle}>
          {t.leftCount(left.length)}
        </Text>
      )}
      {whole && left.length > 0 && (
        <>
          <Text element="h4" size="small" greyed className={s.leftTitle}>
            {t.left}
          </Text>
          <ol className={s.list}>
            {left.map((item) => (
              <Row
                key={item.id}
                {...itemOf(kind, item)}
                value={t.leftRank(item.previousRank, item.rank)}
              />
            ))}
          </ol>
        </>
      )}
    </TitleCard>
  );
}
