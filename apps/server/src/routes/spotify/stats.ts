import {
  Album,
  AlbumDateRatio,
  Artist,
  BestOfHour,
  DifferentArtistsPer,
  FeatRatio,
  ListenCount,
  MostListenedArtists,
  MostListenedSongs,
  SongsPer,
  TimeOfHour,
  TimePer,
  TopItem,
  Track,
} from "@music-metrics/contract";
import { RequestHandler, Response, Router } from "express";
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
import {
  StoredAlbum,
  StoredArtist,
  StoredTrack,
} from "../../database/schemas/types";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { interval, listOrder, toNumber } from "../../tools/zod";
import { statsPerTimesplitRoute } from "./statsPerTimesplit";

export const router = Router();

router.get("/listened_to", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const [listened] = await getSongsPer(user, start, end);
  answer<ListenCount>(res)({ count: listened?.count ?? 0 });
});

statsPerTimesplitRoute<MostListenedSongs[]>(
  router,
  "/most_listened",
)(getMostListenedSongs);
statsPerTimesplitRoute<MostListenedArtists[]>(
  router,
  "/most_listened_artist",
)(getMostListenedArtist);
statsPerTimesplitRoute<SongsPer[]>(router, "/songs_per")(getSongsPer);
statsPerTimesplitRoute<TimePer[]>(router, "/time_per")(getTimePer);
statsPerTimesplitRoute<AlbumDateRatio[]>(
  router,
  "/album_date_ratio",
)(albumDateRatio);
statsPerTimesplitRoute<FeatRatio[]>(router, "/feat_ratio")(featRatio);
statsPerTimesplitRoute<DifferentArtistsPer[]>(
  router,
  "/different_artists_per",
)(differentArtistsPer);

router.get("/time_per_hour_of_day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getDayRepartition(user, start, end);
  answer<TimeOfHour[]>(res)(result);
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
    answer<TopItem[]>(res)(result);
  });
}

// The genres the lists of the period are narrowed to, the best first.
router.get("/top/genres", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const { genres } = await getGenres(user, start, end);
  answer<string[]>(res)(genres.map(({ genre }) => genre));
});

// The items of a kind the most listened to at each hour of the day
const bestOfHourRoute =
  <Item extends StoredTrack | StoredAlbum | StoredArtist>(
    itemType: ItemType,
    send: (
      res: Response,
      items: Awaited<ReturnType<typeof getBestOfHour<Item>>>,
    ) => void,
  ): RequestHandler =>
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end } = validate(req.query, interval);

    send(res, await getBestOfHour<Item>(itemType, user, start, end));
  };

router.get(
  "/top/hour-repartition/songs",
  isLoggedOrGuest,
  bestOfHourRoute<StoredTrack>(ItemType.track, (res, items) =>
    answer<BestOfHour<Track>[]>(res)(items),
  ),
);
router.get(
  "/top/hour-repartition/albums",
  isLoggedOrGuest,
  bestOfHourRoute<StoredAlbum>(ItemType.album, (res, items) =>
    answer<BestOfHour<Album>[]>(res)(items),
  ),
);
router.get(
  "/top/hour-repartition/artists",
  isLoggedOrGuest,
  bestOfHourRoute<StoredArtist>(ItemType.artist, (res, items) =>
    answer<BestOfHour<Artist>[]>(res)(items),
  ),
);
