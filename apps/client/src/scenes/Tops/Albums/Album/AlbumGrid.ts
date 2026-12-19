import { commonUnits } from "../../../../components/Grid/commonUnits";
import { useMeasures } from "../../measures";

export function useAlbumGrid() {
  const { units } = useMeasures();

  return {
    rank: { unit: commonUnits.rank, key: "rank" },
    cover: { unit: commonUnits.cover, key: "cover" },
    title: { unit: commonUnits.mainTitle, key: "title" },
    count: { unit: units.count, key: "count" },
    total: { unit: units.total, key: "total" },
  } as const;
}
