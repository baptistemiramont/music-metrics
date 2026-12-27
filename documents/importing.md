# Importing past history

Music Metrics only retrieves the listens of the last 24 hours once an account is registered, as Spotify gives no more. The earlier ones come from the files Spotify provides on request, in one of two forms.

Both can go in the same import: in the **Settings** page of the app, add the folder of each, then start it. The app keeps the files it reads and leaves the others out, the videos among them.

The listens of the extended streaming history show up within minutes, under the title, the artist and the album the export gives. Spotify is then asked for the rest, the covers, the featured artists, the durations and the release dates, for the versions listened to last first, then for the images of the artists. Until then, the statistics that need them, by release year for one, are incomplete.

A play is counted once, whether it was recorded by the server, imported before or held by both exports, so the same files can be imported again. The two exports tell the same play by the minute it ended and how long it was played, even when Spotify renamed the song in between.

## Extended streaming history (recommended)

The whole history since the creation of the Spotify account, which Spotify takes up to 30 days to send.

1. Request the **Extended streaming history** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, add its folder, or its files starting with `Streaming_History_Audio_`, then start the import.

Imported after the account data, it corrects the listens it holds too: they take the version Spotify names, where the search of the account data may have found another release, and the second they ended. A version Spotify no longer has keeps its listens, under the names of the export.

### Podcasts and audiobooks

The same files hold the podcasts and the audiobooks, among the songs. They show up on the **Podcasts** and **Audiobooks** pages, and count in no statistic of the music. The recap of a year with some has a card for each, once it is counted again after the import. Files imported before the app read them can be imported again: the songs are not counted twice.

- **Only an import brings them**: Spotify lists none as recently played, so both pages stop at the last play of the last export imported, and say when it was.
- **A play under 30 seconds is left out**, as for the songs, and the plays of an episode that overlap by more than a minute count once.
- **The covers come later**, one request each, within the request budget. An icon stands for those Spotify does not give: audiobooks are only served in some countries.

### Local files

A play of a local file whose line holds the URI the `Playlist` files give it, `spotify:local:` followed by its artist, its album, its title and its duration, counts under that title, that artist and that album, as in the account data below. No export has shown such a line yet: a play whose line holds neither URI nor title is skipped, as the plays Spotify lost the title of.

## Account data

The history of the last year, which Spotify takes up to 5 days to send.

1. Request the **Account data** on the [privacy page](https://www.spotify.com/us/account/privacy/) of Spotify.
2. In the **Settings** page of the app, add its folder, or its files starting with `StreamingHistory`, those of the podcasts and the audiobooks included, along with the ones starting with `Playlist` if you added local files to Spotify, and `YourLibrary.json` for the artists you told Spotify not to play, then start the import.

It names no version, so each of its songs is searched on Spotify, but for the plays the extended streaming history already holds: given together, only the last days and the local files are left to it. Spotify allows far fewer searches a day than other requests, some 800 seen in December 2026.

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

The listens of the extended streaming history take minutes. What is asked of Spotify takes longer: the imports, the details they left to ask for and the ISRC lookups share a request budget, 4500 requests over the last 24 hours unless an admin sets another in **Settings → Admin**: they spread over the day 90% of what the listens and the pages leave of it, about one request every 21 seconds, so that the listens of the day keep coming in under the quota Spotify gives personal applications. The details of the versions are asked 50 at a time by id, and one by one by name, as Spotify gives each way a daily quota of its own; the images of the artists are asked one by one beside them. Expect some 1,300 versions a day: those of years of history take one or two weeks. The account data alone searches each of its songs, which takes days for a year, and its listens show up as the import goes.

The **Settings** page follows the import: the share of the listens of its files it has read, the songs of the account data it has looked up on Spotify, out of those it has to since it started or resumed, until when it waits for the quota or the budget. Under it, a bar gives the share of your listens whose details came, with the versions and the artists still to come, the month reached, and until when the versions wait.

## When an import stops

- **The Spotify quota is exceeded**: the import waits until it resets, then goes on by itself. The **Settings** page says until when.
- **The request budget is used up**: the import waits until enough requests leave its 24 hours, then goes on by itself. The **Settings** page says until when.
- **You pause it**: from its menu in the **Settings** page. It stops before its next request to Spotify, even while it waits for the quota, and keeps its place in the files until it is resumed or cleaned up from the same menu.
- **The server restarts**: the import resumes where it stopped, unless it was paused, as long as the uploaded files are still there. They are stored in `/tmp/imports`: mount a volume on it, as [`compose.yaml`](../compose.yaml) does, to keep them when the container is recreated. Those that no import needs any more are removed when the server starts.
- **The import does not start**: its files cannot be read, for instance. They are removed from the server at once: upload them again to retry.
- **A request keeps failing**: the import fails after 10 attempts in a row, and can be retried from the **Settings** page until it is cleaned there.

Imports keep the tracks they looked up in memory, to request each of them only once. `MAX_IMPORT_CACHE_SIZE` limits how many.
