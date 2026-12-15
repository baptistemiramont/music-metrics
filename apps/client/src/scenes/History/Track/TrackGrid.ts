import { commonUnits } from "../../../components/Grid/commonUnits";

export const trackGrid = {
  rank: { unit: commonUnits.rank, key: "rank" },
  cover: { unit: commonUnits.cover, key: "cover" },
  title: { unit: commonUnits.mainTitle, key: "title" },
  album: { unit: commonUnits.secondaryTitle, key: "album" },
  duration: { unit: commonUnits.duration, key: "duration" },
  listened: (isMobile: boolean) => ({
    unit: isMobile ? "max-content" : commonUnits.date,
    key: "listened",
  }),
  option: { unit: commonUnits.options, key: "option" },
} as const;
