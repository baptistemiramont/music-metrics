import { commonUnits } from "../../../../components/Grid/commonUnits";
import { useMeasures } from "../../measures";

export function useArtistGrid() {
  const { units } = useMeasures();

  return {
    rank: { unit: commonUnits.rank, key: "rank" },
    cover: { unit: commonUnits.cover, key: "cover" },
    title: { unit: commonUnits.mainTitle, key: "title" },
    genres: { unit: "2fr", key: "genres" },
    count: { unit: units.count, key: "count" },
    total: { unit: units.total, key: "total" },
  } as const;
}
