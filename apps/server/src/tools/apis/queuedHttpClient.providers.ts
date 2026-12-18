import { recordSpotifyRequest } from "../../database/queries/spotifyRequests";
import { QueuedHttpClientFactory } from "./queueHttpClient";

export const spotifyHttpClientFactory = new QueuedHttpClientFactory({
  baseURL: "https://api.spotify.com/v1",
  headers: { "Content-Type": "application/json" },
  onSent: (request) => void recordSpotifyRequest(request),
});
