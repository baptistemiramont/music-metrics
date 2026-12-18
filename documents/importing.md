# Importing past history

Music Metrics only retrieves the listens of the last 24 hours once an account is registered, as Spotify gives no more. The earlier ones come from the files Spotify provides on request, in one of two forms.

It is safer to import them when creating the account: duplicates are detected, but some may still be inserted.

## Extended streaming history (recommended)

The whole history since the creation of the Spotify account, which Spotify takes up to 30 days to send.

1. Request the **Extended streaming history** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, choose the **Extended streaming history** method.
3. Give it the files starting with `Streaming_History_Audio_`, then start the import.

Imported after the account data, it leaves out the period the account data covers: their search may have found another release of a track than the one the extended history names, and the same listen would then count twice. The local files are the exception, as their plays are matched to the ones already stored. The tracks already stored, by an earlier import or by the polling, are not asked of Spotify again, and the others are asked 50 at a time.

### Local files

A play of a local file whose line holds the URI the `Playlist` files give it, `spotify:local:` followed by its artist, its album, its title and its duration, counts under that title, that artist and that album, as in the account data below. No export has shown such a line yet: a play whose line holds neither URI nor title is skipped, as the plays Spotify lost the title of.

## Account data

The history of the last year, which Spotify takes up to 5 days to send.

1. Request the **Account data** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, choose the **Account data** method.
3. Give it the files starting with `StreamingHistory`, along with the ones starting with `Playlist` if you added local files to Spotify, and `YourLibrary.json` for the artists you told Spotify not to play, then start the import.

### Local files

Spotify leaves out the title of the local files in this history: their plays all read `Unknown Track`, by `Unknown Artist`. The `Playlist` files hold the title and the duration of the local files of your playlists, so that a play as long as one of them, and only one, takes its title, its artist and its album. It then counts as any other track, with a **Local** tag, and for its artist on Spotify when you already listen to them there.

- **A play cut short is not recognized**, nor is a file missing from your playlists: they read `Unidentified local file`, and count in the totals and the history but in no ranking. A play cut short may also last as long as another file, and be taken for it.
- **Importing the same files again corrects the past imports**, which used to store these plays under a track of Spotify named `Unknown Track`. Nothing is counted twice.
- **Both exports count a play once**: the account data writes the minute a play ended at, the extended streaming history its second, so a play ending less than a minute apart from one already imported is the same.
- **A local artist can be linked to an artist of Spotify**, from the menu of their page: their files then count for that artist, on your past plays as on the next imports. The menu of the artist of Spotify lists the local artists linked to them, and unlinks them. As the tracks and the artists, a link is shared by the users of the server.
- **A local file cannot be played from the app**, nor added to a playlist created from it.

### Artists blocked on Spotify

The artists you told Spotify not to play are listed in `YourLibrary.json`, and nowhere in the API of Spotify. Imported along the history, they read with a **Blocked** tag wherever they are named, and still count in the statistics as any other artist.

- **The last `YourLibrary.json` imported is the one that counts**: an artist you no longer block on Spotify loses the tag at the next import of this file. An import without it leaves the tags as they were.
- **The blacklist of the app is another thing**: it hides an artist from the statistics, which the tag never does.

## How long an import takes

The imports and the ISRC lookups running together share a request budget, 4500 requests over the last 24 hours unless an admin sets another in **Settings → Admin**: they spread over the day 90% of what the listens and the pages leave of it, about one request every 21 seconds, so that the listens of the day keep coming in under the quota Spotify gives personal applications. The extended streaming history asks for its versions 50 at a time, the account data searches each of its versions, and both ask for the artists they do not know one by one: years of extended history take a day or more, the year of the account data takes days. Imported listens show up as the import goes.

The **Settings** page follows the import: the share of the listens of its files it has read, the versions of the extended streaming history or the songs of the account data it has looked up on Spotify, out of those it has to since it started or resumed, and until when it waits for the quota or the budget.

## When an import stops

- **The Spotify quota is exceeded**: the import waits until it resets, then goes on by itself. The **Settings** page says until when.
- **The request budget is used up**: the import waits until enough requests leave its 24 hours, then goes on by itself. The **Settings** page says until when.
- **You pause it**: from its menu in the **Settings** page. It stops before its next request to Spotify, even while it waits for the quota, and keeps its place in the files until it is resumed or cleaned up from the same menu.
- **The server restarts**: the import resumes where it stopped, unless it was paused, as long as the uploaded files are still there. They are stored in `/tmp/imports`: mount a volume on it, as [`compose.yaml`](../compose.yaml) does, to keep them when the container is recreated. Those that no import needs any more are removed when the server starts.
- **The import does not start**: its files cannot be read, for instance. They are removed from the server at once: upload them again to retry.
- **A request keeps failing**: the import fails after 10 attempts in a row, and can be retried from the **Settings** page until it is cleaned there. With the extended streaming history, a version that Spotify does not have is skipped.

Imports keep the tracks they looked up in memory, to request each of them only once. `MAX_IMPORT_CACHE_SIZE` limits how many.
