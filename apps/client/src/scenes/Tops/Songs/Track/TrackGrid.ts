import { commonUnits } from "../../../../components/Grid/commonUnits";
import { useMeasures } from "../../measures";

export function useTrackGrid() {
  const { units } = useMeasures();

  return {
    rank: { unit: commonUnits.rank, key: "rank" },
    cover: { unit: commonUnits.cover, key: "cover" },
    title: { unit: commonUnits.mainTitle, key: "title" },
    album: { unit: commonUnits.secondaryTitle, key: "album" },
    duration: { unit: commonUnits.duration, key: "duration" },
    count: { unit: units.count, key: "count" },
    total: { unit: units.total, key: "total" },
    options: { unit: commonUnits.options, key: "options" },
  } as const;
}
