import {
  ArtistTimelineResponse,
  Stretch,
} from "../../../services/apis/artists";
import { startsEra } from "../../../services/timeline";
import { divesText, erasText, texts } from "./texts";

// A deep dive, with what the chart calls it
export type NamedStretch = Stretch & { name: string };

// What the chart tells of an artist beside its listens
export interface Story {
  // What it sets beside all the listening: "This artist"
  itemName: string;
  months: {
    // Months "YYYY-MM", both included, as bands behind the bars
    bands: { from: string; to: string }[];
    // What a month in a band is
    inBand: string;
    note: string;
  };
  weeks: {
    // Brighter weeks
    stretches: NamedStretch[];
    note: string;
  };
}

// Its eras over the months, its deep dives over the weeks
export const artistStory = (
  timeline: ArtistTimelineResponse,
  artistName: string,
): Story => {
  const t = texts();
  const dives = timeline.weeks?.dives ?? [];
  const eraStart = startsEra(dives[0], timeline.eras)
    ? t.eraStart(artistName)
    : undefined;
  return {
    itemName: t.shares.items.artist,
    months: {
      bands: timeline.eras,
      inBand: t.months.inEra,
      note: erasText(timeline.eras, timeline.today),
    },
    weeks: {
      stretches: dives.map((dive) => ({
        ...dive,
        name: t.diveNames[dive.kind],
      })),
      note: (timeline.weeks && divesText(timeline.weeks, eraStart)) ?? t.noDive,
    },
  };
};
