import { Button } from "@mui/material";
import { ArrowDownward, ArrowUpward } from "@mui/icons-material";
import clsx from "clsx";
import TitleCard from "../../components/TitleCard";
import { RankedBy, RecapTopItem } from "../../services/apis/recap";
import Row, { itemOf, Kind } from "./Row";
import { rankedValue } from "./texts";
import s from "./index.module.css";

interface MovementProps {
  item: RecapTopItem;
}

// The places an item went up or down since the recap before
export function Movement({ item }: MovementProps) {
  if (item.previousRank === null) {
    return <span className={clsx(s.movement, s.new)}>New</span>;
  }
  const climbed = item.previousRank - item.rank;
  const title = `#${item.previousRank} in the recap before`;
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

const titles: Record<Kind, string> = {
  songs: "Top songs",
  artists: "Top artists",
  albums: "Top albums",
};

interface TopProps {
  kind: Kind;
  items: RecapTopItem[];
  rankedBy: RankedBy;
  compared: boolean;
  onSeeAll: () => void;
}

// A top of the recap, the values as it ranks, whatever the account measures
// since
export default function Top({
  kind,
  items,
  rankedBy,
  compared,
  onSeeAll,
}: TopProps) {
  return (
    <TitleCard
      title={titles[kind]}
      className={s.card}
      right={
        <Button size="small" onClick={onSeeAll}>
          See all
        </Button>
      }>
      <ol className={s.list}>
        {items.map((item) => (
          <Row
            key={item.id}
            place={item.rank}
            {...itemOf(kind, item)}
            value={rankedValue(rankedBy, item.count, item.duration_ms)}
            movement={compared && <Movement item={item} />}
          />
        ))}
      </ol>
    </TitleCard>
  );
}
