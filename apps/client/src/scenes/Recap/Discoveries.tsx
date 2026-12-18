import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { RecapDiscovery } from "../../services/apis/recap";
import Row, { itemOf } from "./Row";
import { plural } from "../../services/numbers";
import { formatDay } from "./texts";
import s from "./index.module.css";

interface DiscoveriesProps {
  kind: "songs" | "artists";
  items: RecapDiscovery[];
}

export default function Discoveries({ kind, items }: DiscoveriesProps) {
  return (
    <TitleCard
      title={kind === "songs" ? "Songs discovered" : "Artists discovered"}
      className={s.card}
      info="First heard in this recap year, and still played 30 days later">
      {items.length === 0 ? (
        <Text size="normal" greyed>
          None in this recap year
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
                    First heard on {formatDay(item.firstListenedOn)}
                  </Text>
                }
                value={plural(item.listens, "listen")}
              />
            );
          })}
        </ol>
      )}
    </TitleCard>
  );
}
