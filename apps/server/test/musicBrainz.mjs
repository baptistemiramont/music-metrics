import { once } from "node:events";
import { createServer } from "node:http";
import { after } from "node:test";

// Answers as MusicBrainz does, for the artists it knows by their Spotify id:
// their genres with the votes of each, a status for the ones it fails on, or
// "unreadable" for an answer that cannot be read.
// Keeps the requests it was sent.
export async function fakeMusicBrainz(artists) {
  const requests = [];
  const http = createServer((req, res) => {
    const url = new URL(req.url, "http://musicbrainz.test");
    requests.push({ url, userAgent: req.headers["user-agent"] });
    const answer = (status, body) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(body === undefined ? "" : JSON.stringify(body));
    };

    if (url.pathname === "/url") {
      const resource = url.searchParams.get("resource") ?? "";
      const spotifyId = resource.split("/artist/")[1];
      const artist = artists[spotifyId];
      if (typeof artist === "number") {
        answer(artist, {});
        return;
      }
      if (artist === "unreadable") {
        res.end("{ relations: [");
        return;
      }
      if (!artist) {
        answer(404, { error: "Not Found" });
        return;
      }
      answer(200, {
        resource,
        relations: [
          { type: "free streaming", artist: { id: `mbid-${spotifyId}` } },
        ],
      });
      return;
    }

    const mbid = /^\/artist\/mbid-(.+)$/.exec(url.pathname)?.[1];
    const artist = mbid && artists[mbid];
    if (!artist || typeof artist === "number") {
      answer(404, { error: "Not Found" });
      return;
    }
    answer(200, { id: `mbid-${mbid}`, genres: artist });
  }).listen(0, "127.0.0.1");
  await once(http, "listening");
  after(() => http.close());

  return {
    server: { api: `http://127.0.0.1:${http.address().port}`, intervalMs: 0 },
    requests,
  };
}

// Genres as MusicBrainz lists them, each with its votes
export const votes = (...genres) =>
  genres.map(([name, count]) => ({ id: `genre-${name}`, name, count }));
