import Text from "../../components/Text";
import WeeksCurve from "../../components/WeeksCurve";
import { DiveOfPeriod } from "../../services/apis/discoveries";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDate } from "../../services/statsDays";
import Row, { itemOf } from "../Recap/Row";
import { texts } from "./texts";

interface DiveRowProps {
  dive: DiveOfPeriod;
  place: number;
}

// An artist the account dove into, by its strongest deep dive in the period
export default function DiveRow({ dive, place }: DiveRowProps) {
  const { name, images, round } = itemOf("artists", dive);
  return (
    <Row
      place={place}
      images={images}
      round={round}
      name={name}
      detail={
        <Text size="small" greyed element="div">
          {texts().dives.detail(
            dive.kind === "comeback",
            formatDate(dive.start),
            dive.weeks,
            dive.ongoing,
          )}
        </Text>
      }
      value={sharedTexts().count.listens(dive.plays)}
      curve={<WeeksCurve curve={dive.curve} weeks={dive.weeks} />}
    />
  );
}
