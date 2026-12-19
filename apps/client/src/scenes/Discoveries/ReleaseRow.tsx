import InlineArtist from "../../components/InlineArtist";
import Text from "../../components/Text";
import { Release } from "../../services/apis/discoveries";
import { RankedBy } from "../../services/apis/recap";
import { formatRelease } from "../../services/statsDays";
import Row, { itemOf } from "../Recap/Row";
import { rankedValue } from "../Recap/texts";
import { texts } from "./texts";

interface ReleaseRowProps {
  release: Release;
  place: number;
  rankedBy: RankedBy;
}

// A release of the period, its listening as the list ranks
export default function ReleaseRow({
  release,
  place,
  rankedBy,
}: ReleaseRowProps) {
  const { name, images } = itemOf("albums", release);
  return (
    <Row
      place={place}
      images={images}
      name={name}
      detail={
        <Text size="small" greyed element="div">
          <InlineArtist artist={release.artist} size="small" greyed />
          {texts().releases.detail(
            formatRelease(release.released),
            release.delay,
          )}
        </Text>
      }
      value={rankedValue(rankedBy, release.listens, release.durationMs)}
    />
  );
}
