import Text from "../../components/Text";
import { RecapDiscovery } from "../../services/apis/recap";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDay } from "../../services/statsDays";
import RecapList from "./RecapList";
import Row, { itemOf } from "./Row";
import { texts } from "./texts";

interface DiscoveriesProps {
  kind: "songs" | "artists";
  items: RecapDiscovery[];
  // Under the list
  actions?: React.ReactNode;
}

export default function Discoveries({
  kind,
  items,
  actions,
}: DiscoveriesProps) {
  const t = texts().discoveries;
  const { count } = sharedTexts();

  return (
    <RecapList
      title={kind === "songs" ? t.songs : t.artists}
      info={t.info(30)}
      empty={t.none}
      items={items}
      actions={actions}
      row={(item, place) => {
        const { name, images, round } = itemOf(kind, item);
        return (
          <Row
            key={item.id}
            place={place}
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
      }}
    />
  );
}
