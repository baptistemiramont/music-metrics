import { Router } from "express";
import { z } from "zod";

import {
  albumDateRatio,
  differentArtistsPer,
  featRatio,
  getBest,
  getBestOfHour,
  getDayRepartition,
  getMostListenedArtist,
  getMostListenedSongs,
  getSongsPer,
  getTimePer,
  ItemType,
} from "../../database";
import { getGenres } from "../../database/queries/taste";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { interval, listOrder, toNumber } from "../../tools/zod";
import { statsPerTimesplitRoute } from "./statsPerTimesplit";

export const router = Router();

router.get("/listened_to", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getSongsPer(user, start, end);
  if (result.length > 0) {
    res.status(200).send({ count: result[0].count });
    return;
  }
  res.status(200).send({ count: 0 });
});

statsPerTimesplitRoute(router, "/most_listened", getMostListenedSongs);
statsPerTimesplitRoute(router, "/most_listened_artist", getMostListenedArtist);
statsPerTimesplitRoute(router, "/songs_per", getSongsPer);
statsPerTimesplitRoute(router, "/time_per", getTimePer);
statsPerTimesplitRoute(router, "/album_date_ratio", albumDateRatio);
statsPerTimesplitRoute(router, "/feat_ratio", featRatio);
statsPerTimesplitRoute(router, "/different_artists_per", differentArtistsPer);

router.get("/time_per_hour_of_day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getDayRepartition(user, start, end);
  res.status(200).send(result);
});

const intervalPerSchemaNbOffset = interval.extend({
  nb: z.preprocess(toNumber, z.number().min(1).max(30)),
  offset: z.preprocess(toNumber, z.number().min(0).default(0)),
});

const topItems: [string, ItemType][] = [
  ["/top/songs", ItemType.track],
  ["/top/artists", ItemType.artist],
  ["/top/albums", ItemType.album],
];

for (const [path, itemType] of topItems) {
  // By rank by default, the best first.
  const sorts = Object.keys(itemType.sorts) as [string, ...string[]];
  const topSchema = intervalPerSchemaNbOffset.extend(
    listOrder(sorts, "asc").shape,
  );

  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end, nb, offset, sort, order, search, genre } = validate(
      req.query,
      topSchema,
    );

    const result = await getBest(itemType, user, start, end, nb, offset, {
      sort,
      order,
      search,
      genre,
    });
    res.status(200).send(result);
  });
}

// The genres the lists of the period are narrowed to, the best first.
router.get("/top/genres", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const { genres } = await getGenres(user, start, end);
  res.status(200).send(genres.map(({ genre }) => genre));
});

const bestOfHourItems: [string, ItemType][] = [
  ["/top/hour-repartition/songs", ItemType.track],
  ["/top/hour-repartition/albums", ItemType.album],
  ["/top/hour-repartition/artists", ItemType.artist],
];

for (const [path, itemType] of bestOfHourItems) {
  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end } = validate(req.query, interval);

    const items = await getBestOfHour(itemType, user, start, end);
    res.status(200).send(items);
  });
}
