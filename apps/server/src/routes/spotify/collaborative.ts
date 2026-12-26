import {
  AffinityAlbum,
  AffinityArtist,
  AffinitySong,
  CollaborativeMode,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getCollaborativeBestAlbums,
  getCollaborativeBestArtists,
  getCollaborativeBestSongs,
} from "../../database/queries/collaborative";
import { answer } from "../../tools/answer";
import { affinityAllowed, logged, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { intervalPerSchema } from "../../tools/zod";

export const router = Router();

const collaborativeSchema = intervalPerSchema.extend({
  otherIds: z.array(z.string()).min(1),
  mode: z.enum(CollaborativeMode),
});

function normalizeOtherIdsQuery(query: any) {
  if (query["otherIds[]"]) {
    query.otherIds = Array.isArray(query["otherIds[]"])
      ? query["otherIds[]"]
      : [query["otherIds[]"]];
    delete query["otherIds[]"];
  }
  return query;
}

router.get(
  "/collaborative/top/songs",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );
    const result = await getCollaborativeBestSongs(
      [user._id.toString(), ...otherIds.filter((e) => e.length > 0)],
      start,
      end,
      mode,
      50,
    );
    answer<AffinitySong[]>(res)(result);
  },
);

router.get(
  "/collaborative/top/albums",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );

    const result = await getCollaborativeBestAlbums(
      [user._id.toString(), ...otherIds],
      start,
      end,
      mode,
    );
    answer<AffinityAlbum[]>(res)(result);
  },
);

router.get(
  "/collaborative/top/artists",
  logged,
  affinityAllowed,
  async (req, res) => {
    const normalizedQuery = normalizeOtherIdsQuery(req.query);
    const { user } = req as LoggedRequest;
    const { start, end, otherIds, mode } = validate(
      normalizedQuery,
      collaborativeSchema,
    );

    const result = await getCollaborativeBestArtists(
      [user._id.toString(), ...otherIds],
      start,
      end,
      mode,
    );
    answer<AffinityArtist[]>(res)(result);
  },
);
