import { SpokenKind, SpokenTitle } from "@music-metrics/contract";
import Text from "../../components/Text";
import Row from "../Recap/Row";
import { formatMinutes } from "../Recap/texts";
import { icons } from "./kinds";
import { texts } from "./texts";

interface SpokenTitleRowProps {
  kind: SpokenKind;
  title: SpokenTitle;
  place: number;
}

// A podcast or an audiobook at its place in a top
export default function SpokenTitleRow({
  kind,
  title: { name, images, durationMs, parts },
  place,
}: SpokenTitleRowProps) {
  return (
    <Row
      place={place}
      images={images}
      icon={icons[kind]}
      name={
        <Text title={name} size="normal" element="div">
          {name}
        </Text>
      }
      detail={
        <Text size="small" greyed element="div">
          {texts().countOfParts[kind](parts)}
        </Text>
      }
      value={formatMinutes(durationMs)}
    />
  );
}
