import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { routers } = await importBuilt("./src/app.ts");

// Each route as its method and its full path, in the order Express tries them.
function declaredRoutes() {
  return routers.flatMap(([mountPath, router]) =>
    router.stack
      .filter((layer) => layer.route)
      .flatMap((layer) =>
        Object.keys(layer.route.methods).map(
          (method) =>
            `${method.toUpperCase()} ${mountPath === "/" ? "" : mountPath}${layer.route.path}`,
        ),
      ),
  );
}

describe("the routes of the server", () => {
  it("declares the routes the client and the documentation rely on", () => {
    assert.deepEqual(declaredRoutes(), [
      "GET /",
      "POST /logout",
      "POST /settings",
      "GET /me",
      "POST /generate-public-token",
      "POST /delete-public-token",
      "GET /accounts",
      "PUT /admin/:id",
      "DELETE /account/:id",
      "PUT /rename",
      "GET /oauth/spotify",
      "GET /oauth/spotify/callback",
      "GET /oauth/spotify/me",
      "POST /spotify/play",
      "GET /spotify/gethistory",
      "GET /spotify/removed-listens",
      "GET /spotify/removed-listens/count",
      "POST /spotify/listens/remove",
      "POST /spotify/listens/restore",
      "POST /spotify/listens/restore-all",
      "GET /spotify/listened_to",
      "GET /spotify/most_listened",
      "GET /spotify/most_listened_artist",
      "GET /spotify/songs_per",
      "GET /spotify/time_per",
      "GET /spotify/album_date_ratio",
      "GET /spotify/feat_ratio",
      "GET /spotify/different_artists_per",
      "GET /spotify/time_per_hour_of_day",
      "GET /spotify/top/songs",
      "GET /spotify/top/artists",
      "GET /spotify/top/albums",
      "GET /spotify/top/genres",
      "GET /spotify/collaborative/top/songs",
      "GET /spotify/collaborative/top/albums",
      "GET /spotify/collaborative/top/artists",
      "GET /spotify/top/hour-repartition/songs",
      "GET /spotify/top/hour-repartition/albums",
      "GET /spotify/top/hour-repartition/artists",
      "GET /spotify/top/sessions",
      "GET /spotify/taste/genres",
      "GET /spotify/taste/release_years_per",
      "GET /spotify/habits/days",
      "GET /spotify/habits/parts_of_day",
      "GET /spotify/habits/hooks",
      "GET /spotify/discoveries/songs",
      "GET /spotify/discoveries/artists",
      "GET /spotify/discoveries/returns",
      "GET /spotify/discoveries/hooked",
      "GET /spotify/journey/eras",
      "GET /spotify/journey/forgotten/:items",
      "GET /spotify/journey/always-there/:items",
      "GET /spotify/journey/fastest",
      "GET /spotify/journey/hooks",
      "GET /spotify/on-this-day",
      "GET /spotify/recap",
      "POST /spotify/recap/:year/generate",
      "GET /spotify/playlists",
      "POST /spotify/playlist/create",
      "GET /global/preferences",
      "POST /global/preferences",
      "GET /global/spotify-requests",
      "GET /artist/:ids",
      "GET /artist/:id/stats",
      "GET /artist/:id/rank",
      "GET /artist/:id/timeline",
      "GET /artist/:id/listens",
      "GET /artist/search/:query",
      "POST /artist/blacklist/:id",
      "POST /artist/unblacklist/:id",
      "POST /artist/link/:id/:artistId",
      "POST /artist/unlink/:id",
      "GET /artist/:id/linked",
      "GET /album/:ids",
      "GET /album/:id/stats",
      "GET /album/:id/rank",
      "GET /album/:id/timeline",
      "GET /album/:id/listens",
      "GET /track/:ids",
      "GET /track/:id/stats",
      "GET /track/:id/rank",
      "GET /track/:id/timeline",
      "GET /track/:id/listens",
      "GET /versions/merge",
      "GET /versions/merge/plan",
      "POST /versions/merge/lookups/start",
      "POST /versions/merge/lookups/pause",
      "POST /versions/merge",
      "GET /search/:query",
      "POST /import/privacy",
      "POST /import/full-privacy",
      "POST /import/retry",
      "POST /import/pause/:id",
      "DELETE /import/clean/:id",
      "GET /imports",
      "GET /metrics",
    ]);
  });
});
