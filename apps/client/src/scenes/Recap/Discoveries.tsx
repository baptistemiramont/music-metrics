import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { RecapDiscovery } from "../../services/apis/recap";
import Row, { itemOf } from "./Row";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDay } from "../../services/statsDays";
import { texts } from "./texts";
import s from "./index.module.css";

interface DiscoveriesProps {
  kind: "songs" | "artists";
  items: RecapDiscovery[];
}

export default function Discoveries({ kind, items }: DiscoveriesProps) {
  const t = texts().discoveries;
  const { count } = sharedTexts();

  return (
    <TitleCard
      title={kind === "songs" ? t.songs : t.artists}
      className={s.card}
      info={t.info(30)}>
      {items.length === 0 ? (
        <Text size="normal" greyed>
          {t.none}
        </Text>
      ) : (
        <ol className={s.list}>
          {items.map((item, index) => {
            const { name, images, round } = itemOf(kind, item);
            return (
              <Row
                key={item.id}
                place={index + 1}
                images={images}
                round={round}
                name={name}
                detail={
                  <Text size="small" greyed element="div">
                    {t.firstHeard(formatDay(item.firstListenedOn))}
                  </Text>
                }
                value={count.listens(item.listens)}
              />
            );
          })}
        </ol>
      )}
    </TitleCard>
  );
}
