import {
  ArtistTimelineResponse,
  Stretch,
} from "../../../services/apis/artists";
import { SongTimelineResponse } from "../../../services/apis/tracks";
import { startsEra, stretchMonths } from "../../../services/timeline";
import { weekStartsOn } from "../../../services/week";
import { divesText, erasText, hooksText, texts } from "./texts";

// A deep dive or a hook, with what the chart calls it
export type NamedStretch = Stretch & { name: string };

// What the chart tells of an artist, a song or an album beside its listens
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

// Its hooks, over the months and the weeks
export const songStory = (timeline: SongTimelineResponse): Story => {
  const t = texts();
  const hooks = timeline.weeks?.hooks ?? [];
  const note = hooksText(hooks) ?? t.noHook;
  return {
    itemName: t.shares.items.song,
    months: {
      bands: hooks.map((hook) =>
        stretchMonths(hook, timeline.today, weekStartsOn()),
      ),
      inBand: t.months.inHook,
      note,
    },
    weeks: {
      stretches: hooks.map((hook) => ({
        ...hook,
        name: t.hookNames[hook.kind],
      })),
      note,
    },
  };
};

// Its listens alone: an album has neither eras, deep dives nor hooks
export const albumStory = (): Story => ({
  itemName: texts().shares.items.album,
  months: { bands: [], inBand: "", note: "" },
  weeks: { stretches: [], note: "" },
});
