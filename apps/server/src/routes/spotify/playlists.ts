import { CollaborativeMode, Playlist } from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getArtists,
  getArtistSongs,
  getBest,
  getTrackBySpotifyId,
  ItemType,
} from "../../database";
import { getCollaborativeBestSongs } from "../../database/queries/collaborative";
import { answer } from "../../tools/answer";
import { uniq } from "../../tools/arrays";
import { DateFormatter, intervalToDisplay } from "../../tools/date";
import {
  MalformedError,
  MusicMetricsError,
  NotFoundError,
} from "../../tools/errors/error";
import { isLocalId } from "../../tools/localFiles";
import {
  assertAffinityAllowed,
  logged,
  validate,
  withHttpClient,
} from "../../tools/middleware";
import { LoggedRequest, SpotifyRequest } from "../../tools/types";
import { interval } from "../../tools/zod";

export const router = Router();

const playSchema = z.object({ id: z.string() });

router.post("/play", logged, withHttpClient, async (req, res) => {
  const { client } = req as SpotifyRequest;
  const { id } = validate(req.body, playSchema);

  const track = await getTrackBySpotifyId(id);
  if (!track || track.is_local) {
    throw new MalformedError();
  }
  await client.playTrack(track.uri);
  res.status(200).end();
});

router.get("/playlists", logged, withHttpClient, async (req, res) => {
  const { client, user } = req as LoggedRequest & SpotifyRequest;

  const playlists = await client.playlists();
  answer<Playlist[]>(res)(
    playlists.filter((playlist) => playlist.owner.id === user.spotifyId),
  );
});

const createPlaylistBase = z.object({
  playlistId: z.string().optional(),
  name: z.string().optional(),
  sortKey: z.string().default("count"),
});

const createPlaylistFromTop = z.object({
  type: z.literal("top"),
  interval,
  nb: z.number(),
});

const createPlaylistFromAffinity = z.object({
  type: z.literal("affinity"),
  interval,
  nb: z.number(),
  userIds: z.array(z.string()),
  mode: z.enum(CollaborativeMode),
});

const createPlaylistFromSpecific = z.object({
  type: z.literal("specific"),
  songIds: z.array(z.string()),
});

const createPlaylistFromArtistTop = z.object({
  type: z.literal("top-artist"),
  nb: z.number(),
  artistId: z.string(),
});

const createPlaylist = z.discriminatedUnion("type", [
  createPlaylistBase.extend(createPlaylistFromTop.shape),
  createPlaylistBase.extend(createPlaylistFromSpecific.shape),
  createPlaylistBase.extend(createPlaylistFromAffinity.shape),
  createPlaylistBase.extend(createPlaylistFromArtistTop.shape),
]);

class OnlyLocalFilesError extends MusicMetricsError {
  type = "MALFORMED" as const;
  code = "NO_SPOTIFY_TRACKS";
}

router.post("/playlist/create", logged, withHttpClient, async (req, res) => {
  const { client, user } = req as LoggedRequest & SpotifyRequest;
  const body = validate(req.body, createPlaylist);

  if (!body.playlistId && !body.name) {
    throw new MalformedError();
  }

  let playlistName = body.name;
  let spotifyIds: string[];
  if (body.type === "top") {
    const { interval: intervalData, nb } = body;
    const items = await getBest(
      ItemType.track,
      user,
      intervalData.start,
      intervalData.end,
      nb,
      0,
    );
    spotifyIds = items.map((item) => item.track.id);
    if (!playlistName) {
      playlistName = `Top songs • ${intervalToDisplay(
        user.settings.dateFormat,
        intervalData.start,
        intervalData.end,
      )}`;
    }
  } else if (body.type === "affinity") {
    await assertAffinityAllowed();
    if (!playlistName) {
      playlistName = `Music Metrics Playlist • ${DateFormatter.toDayMonthYear(user.settings.dateFormat, new Date())}`;
    }
    const affinity = await getCollaborativeBestSongs(
      body.userIds,
      body.interval.start,
      body.interval.end,
      body.mode,
      body.nb,
    );
    spotifyIds = affinity.map((item) => item.track.id);
  } else if (body.type === "top-artist") {
    const [artist] = await getArtists([body.artistId]);
    if (!artist) {
      throw new NotFoundError();
    }
    const mostListened = await getArtistSongs(user, artist.id, body.nb);
    spotifyIds = mostListened.items.map((item) => item.track.id);
    if (!playlistName) {
      playlistName = `My top of ${artist.name}`;
    }
  } else {
    if (!playlistName) {
      playlistName = `Music Metrics Playlist • ${DateFormatter.toDayMonthYear(user.settings.dateFormat, new Date())}`;
    }
    spotifyIds = uniq(body.songIds);
  }
  // Spotify cannot add a local file to a playlist, and would refuse the tracks
  // sent along.
  spotifyIds = spotifyIds.filter((id) => !isLocalId(id));
  if (spotifyIds.length === 0) {
    throw new OnlyLocalFilesError();
  }
  if (body.playlistId) {
    await client.addToPlaylist(body.playlistId, spotifyIds);
  } else {
    await client.createPlaylist(playlistName, spotifyIds);
  }
  res.status(204).end();
});
