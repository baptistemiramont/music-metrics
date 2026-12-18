// Stops an import its account paused, at its next element or its next request
// to Spotify, even while it waits for the quota.
export class ImportPausedError extends Error {
  name = "ImportPausedError";

  constructor() {
    super("The import was paused by its account");
  }
}
