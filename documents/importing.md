# Importing past history

Music Metrics only retrieves the listens of the last 24 hours once an account is registered, as Spotify gives no more. The earlier ones come from the files Spotify provides on request, in one of two forms.

It is safer to import them when creating the account: duplicates are detected, but some may still be inserted.

## Extended streaming history (recommended)

The whole history since the creation of the Spotify account, which Spotify takes up to 30 days to send.

1. Request the **Extended streaming history** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, choose the **Extended streaming history** method.
3. Give it the files starting with `Streaming_History_Audio_`, then start the import.

## Account data

The history of the last year, which Spotify takes up to 5 days to send.

1. Request the **Account data** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, choose the **Account data** method.
3. Give it the files starting with `StreamingHistory`, then start the import.

## When an import stops

- **The Spotify quota is exceeded**: the import pauses until it resets, then resumes by itself. The logs of the server say until when.
- **The server restarts**: the import resumes where it stopped, as long as the uploaded files are still there. They are stored in `/tmp/imports`: mount a volume on it, as [`deploy/compose.yml`](../deploy/compose.yml) does, to keep them when the container is recreated.
- **A request keeps failing**: with the account data, the import fails after 10 attempts in a row, and can be retried from the **Settings** page until it is cleaned there. With the extended streaming history, a track that Spotify does not return is skipped.

Imports keep the tracks they looked up in memory, to request each of them only once. `MAX_IMPORT_CACHE_SIZE` limits how many.
