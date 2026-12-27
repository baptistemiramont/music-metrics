# Music Metrics server

## Table of Contents

- [Prometheus](#prometheus)
- [API](#api)
  - [Authentication](#authentication)
    - [OAuth](#oauth)
  - [User Management](#user-management)
    - [Account](#account)
    - [Admin](#admin)
    - [Versions](#versions)
  - [Spotify Integration](#spotify-integration)
    - [Playback](#playback)
    - [Playlist Management](#playlist-management)
  - [History & Statistics](#history--statistics)
    - [Top Items](#top-items)
    - [Collaborative Features](#collaborative-features)
    - [Recap](#recap)
  - [Search](#search)
  - [Artist](#artist)
  - [Album](#album)
  - [Track](#track)
  - [Import](#import)
  - [Global Preferences](#global-preferences)
  - [Account Settings](#account-settings)
  - [Notifications](#notifications)

## Prometheus

You can access various prometheus metrics through `/metrics`:

- **http_requests_total**: Total number of HTTP requests
- **http_request_duration_nanoseconds**: Duration of HTTP requests in nanoseconds
- **imports_total**: Total number of imports
- **ingested_tracks_total**: Total number of ingested tracks from Spotify API
- **ingested_albums_total**: Total number of ingested albums from Spotify API
- **ingested_artists_total**: Total number of ingested artists from Spotify API

The `endpoint` label of the HTTP metrics is the route as it is declared, such as `/artist/:id/stats`, or `other` when no route answers the request, as for the files under `/static`.

You will need to define to environment variable in the server:

- **PROMETHEUS_USERNAME**: the basic auth username expected by the server to authorize the request
- **PROMETHEUS_PASSWORD**: the expected password

Those values are to be referenced in the configuration of your Prometheus instance:

```yml
scrape_configs:
  - job_name: "music_metrics"
    basic_auth:
      username: "myuser" # PROMETHEUS_USERNAME
      password: "mypassword" # PROMETHEUS_PASSWORD
    static_configs:
      - targets: ["example.com:443"]
```

## API

Every error of the routes below, as of an address the server does not serve, answers its status with a body that names it, `{ "code": string }`. A refused request has the code of its kind (`MALFORMED`, `NOT_FOUND`, `NOT_LOGGED`...) unless its route documents a more precise one. An unexpected error has `UNKNOWN`, its details stay in the logs.

## Authentication

### OAuth

#### `GET /oauth/spotify`

Initiates Spotify OAuth flow.

**Response:**

- Redirects to Spotify login page
- For development: Returns 204 if offline mode enabled

#### `GET /oauth/spotify/callback`

Handles Spotify OAuth callback.

**Query Parameters:**

- `code`: string - OAuth code from Spotify
- `state`: string - State parameter for security

**Response:**

- Redirects to client application
- `503`: Error with code "TOO_MANY_PENDING_REQUESTS", when 20 logins are already waiting for Spotify

#### `GET /oauth/spotify/me`

Gets current user's Spotify profile.

**Response:**

- `200`: Spotify user profile
- `500`: `{ "code": "SPOTIFY_ERROR" }`, Spotify did not give the account

## User Management

### Account

#### `GET /me`

Get current user information.

**Response:**

```json
{
  "status": boolean,
  "user": UserObject // Only if status is true
}
```

#### `GET /accounts`

Get list of all users (requires authentication).

**Response:**

```json
[{
  "id": string,
  "username": string,
  "admin": boolean,
  "firstListenedAt": Date
}]
```

#### `PUT /rename`

Change username.

**Body:**

```json
{
  "newName": string // 2-64 characters
}
```

**Response:**

- `204`: Success
- `500`: Error

### Admin

#### `PUT /admin/:id`

Set user admin status (requires admin).

**Parameters:**

- `id`: User ID

**Body:**

```json
{
  "status": boolean
}
```

**Response:**

- `204`: Success
- `400`: `{ "code": "CANNOT_HAVE_ZERO_ADMIN" }`, the last admin cannot be removed
- `500`: Error

#### `DELETE /account/:id`

Delete user account (requires admin), with its imports and their files.

**Parameters:**

- `id`: User ID

**Response:**

- `204`: Success
- `404`: User not found
- `409`: `{ "code": "IMPORT_RUNNING" }`, the account is importing
- `500`: Error

### Versions

The versions of a song (single, album track, compilation) share its ISRC. New listens of a version already known count under the primary version of its song. The versions stored before are merged from these routes, which all require admin rights: they change the statistics of every account.

#### `GET /versions/merge`

The ISRC lookups and the last merge.

**Response:**

```json
{
  "lookups": {
    "state": "not-started" | "running" | "paused" | "user-missing",
    "quotaUntil": "2026-12-17T10:00:00.000Z",
    "waitReason": "quota" | "budget",
    "found": number,
    "none": number,
    "remaining": number
  },
  "merging": boolean,
  "lastMerge": { "at": "2026-12-17T09:00:00.000Z", "versionsMerged": number, "listensMoved": number }
}
```

`found` counts the versions Spotify gave an ISRC for, `none` those it gave none, `remaining` those left to look up. `quotaUntil` is set while the lookups wait for the Spotify quota, or for the request budget to have room again, which `waitReason` tells apart.

#### `POST /versions/merge/lookups/start`

Starts the ISRC lookups, or resumes them, with the account of this admin. They ask Spotify about 50 versions at once, each request taking its turn in the request budget with those of the imports, and give way to imports.

**Response:**

- `204`: Success

#### `POST /versions/merge/lookups/pause`

Pauses the lookups until an admin starts them again, also across restarts.

**Response:**

- `204`: Success

#### `GET /versions/merge/plan`

The songs that would be merged now, the most listened first.

**Response:**

```json
{
  "groups": [
    {
      "isrc": "GBAYE0000001",
      "primary": { "id": "...", "name": "...", "artist": "...", "album": "...", "albumImages": [], "listens": 40 },
      "versions": [{ "id": "...", "name": "...", "artist": "...", "album": "...", "albumImages": [], "listens": 10 }]
    }
  ],
  "versionsToMerge": number,
  "listensToMove": number,
  "isrcsToStore": number
}
```

#### `POST /versions/merge`

Merges the groups shown by the plan, as the plan gave them: the listens of each version move to the primary version and keep their listened album. A group that found another version since it was shown, or whose primary version changed with new listens, is left for the next plan. The ISRCs found for a single version are stored.

**Body:**

```json
{
  "groups": [
    { "isrc": "GBAYE0000001", "primaryId": "...", "versionIds": ["..."] }
  ]
}
```

**Response:**

- `200`: `{ "versionsMerged": number, "listensMoved": number }`
- `409`: `{ "code": "MERGE_RUNNING" }`, another merge is running

## Spotify Integration

### Playback

#### `POST /spotify/play`

Start playback of a track.

**Body:**

```json
{
  "id": string // Spotify track ID
}
```

**Response:**

- `200`: Success
- `400`: Invalid track, or `{ "code": "NO_ACTIVE_DEVICE" | "PREMIUM_REQUIRED" | ... }`, the reason the player of Spotify refused it
- `500`: Server error

### Playlist Management

#### `GET /spotify/playlists`

Get user's Spotify playlists.

**Response:**

- `200`: Array of user's Spotify playlists

#### `POST /spotify/playlist/create`

Create a new Spotify playlist, a private one, or add songs to an existing playlist. The local files are left out, as Spotify takes none in a playlist.

**Body:**

```json
{
  "playlistId": string?, // Existing playlist ID (optional)
  "name": string?, // New playlist name (optional)
  "sortKey": string?, // Sort key for tracks (default "count")
  "type": "top" | "affinity" | "top-artist" | "specific", // Playlist type

  // For type "top"
  "interval": {
    "start": date,
    "end": date
  },
  "nb": number, // Number of tracks to include

  // For type "affinity"
  "interval": {
    "start": date,
    "end": date
  },
  "nb": number, // Number of tracks to include
  "userIds": string[], // User IDs for collaboration
  "mode": "intersection" | "union", // Collaboration mode

  // For type "top-artist"
  "artistId": string, // Artist whose top songs to include
  "nb": number, // Number of tracks to include

  // For type "specific"
  "songIds": string[] // Song IDs to add, in this order
}
```

**Response:**

- `204`: Successfully created or updated playlist
- `400`: Invalid request, or `{ "code": "NO_SPOTIFY_TRACKS" }`, the tracks to add are all local files
- `401`: Not logged in
- `403`: `{ "code": "AFFINITY_NOT_ALLOWED" }`, an affinity playlist while an admin disabled the affinity
- `404`: Artist not found
- `500`: Server error

## History & Statistics

#### `GET /spotify/gethistory`

Get user's listening history.

**Query Parameters:**

- `number`: number - Maximum number of items to return (max 20)
- `offset`: number - Number of items to skip
- `start`: date (optional) - Start date
- `end`: date (optional) - End date
- `sort`: string - Column to sort by, `date` or `duration` (the time listened) (default `date`)
- `order`: string - Way to sort, `asc` or `desc` (default `desc`)
- `search`: string (optional, 64 characters at most) - Keeps the listens whose song title or credited artists, or the album they were played from, hold it, whatever its case or accents
- `genre`: string (optional, 128 characters at most) - Keeps the listens of the songs whose main artist has this genre

**Response:**

- `200`: Array of listening history items, each with the album it was played from under `album`, or the album of the primary version of its song when that one is gone

#### `GET /spotify/listened_to`

Get count of songs listened to in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: `{ count: number }`

#### `GET /spotify/most_listened`

Get most listened songs in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Array of most listened songs with counts

#### `GET /spotify/most_listened_artist`

Get most listened artists in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Array of most listened artists with counts

#### `GET /spotify/songs_per`

Get song count per time unit.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Array of time periods with song counts

#### `GET /spotify/time_per`

Get listening time per time unit.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Array of time periods with listening durations

#### `GET /spotify/album_date_ratio`

Get album release date distribution for listened tracks.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Distribution of tracks by album release date

#### `GET /spotify/feat_ratio`

Get ratio of songs featuring multiple artists.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Ratio data for featured vs. non-featured tracks

#### `GET /spotify/different_artists_per`

Get count of unique artists listened to per time unit.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)

**Response:**

- `200`: Count of unique artists per time unit

#### `GET /spotify/time_per_hour_of_day`

Get listening distribution by hour of day.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Distribution of listening time by hour

### Top Items

#### `GET /spotify/top/songs`

Get top songs in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `nb`: number - Number of items to return (1-30)
- `offset`: number - Number of items to skip (default 0)
- `sort`: string - Column to sort by, `rank`, `name`, `album`, `duration` (of the song), `count` or `total` (the time listened) (default `rank`)
- `order`: string - Way to sort, `asc` or `desc` (default `asc`)
- `search`: string (optional, 64 characters at most) - Keeps the songs whose title, credited artists or album hold it, whatever its case or accents
- `genre`: string (optional, 128 characters at most) - Keeps the songs whose main artist has this genre

**Response:**

- `200`: Array of top song objects, each with its `rank` among all of them, whatever the sort, the search and the genre, and with `first_count` and `first_duration_ms`, the listens and the time of the song ranked first

#### `GET /spotify/top/artists`

Get top artists in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `nb`: number - Number of items to return (1-30)
- `offset`: number - Number of items to skip (default 0)
- `sort`: string - Column to sort by, `rank`, `name`, `genres` (the artists without one last), `count` or `total` (the time listened) (default `rank`)
- `order`: string - Way to sort, `asc` or `desc` (default `asc`)
- `search`: string (optional, 64 characters at most) - Keeps the artists whose name or genres hold it, whatever its case or accents
- `genre`: string (optional, 128 characters at most) - Keeps the artists that have this genre

**Response:**

- `200`: Array of top artist objects, each with its `rank` among all of them, whatever the sort, the search and the genre, and with `first_count` and `first_duration_ms`, the listens and the time of the artist ranked first

#### `GET /spotify/top/albums`

Get top albums in a time period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `nb`: number - Number of items to return (1-30)
- `offset`: number - Number of items to skip (default 0)
- `sort`: string - Column to sort by, `rank`, `name`, `count` or `total` (the time listened) (default `rank`)
- `order`: string - Way to sort, `asc` or `desc` (default `asc`)
- `search`: string (optional, 64 characters at most) - Keeps the albums whose name or artists hold it, whatever its case or accents
- `genre`: string (optional, 128 characters at most) - Keeps the albums whose `artist` has this genre

**Response:**

- `200`: Array of top album objects, each with its `rank` among all of them, whatever the sort, the search and the genre, and with `first_count` and `first_duration_ms`, the listens and the time of the album ranked first

#### `GET /spotify/top/genres`

Get the genres listened to in a time period, the lists can be narrowed to each of them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Array of genre names, the most listened first

#### `GET /spotify/top/hour-repartition/songs`

Get top songs by hour of day.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Top songs for each hour of the day

#### `GET /spotify/top/hour-repartition/albums`

Get top albums by hour of day.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Top albums for each hour of the day

#### `GET /spotify/top/hour-repartition/artists`

Get top artists by hour of day.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Top artists for each hour of the day

#### `GET /spotify/top/sessions`

Get longest listening sessions.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

- `200`: Array of listening session data

### Taste

#### `GET /spotify/taste/genres`

The best genres of the period, each listen counted for the genres of its main artist, ranked by listens or by time as the account measures them, with the 3 artists of each genre the most listened to, the limit first or all of them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Genres listed (optional, all by default)

**Response:**

```json
{
  "listened": { "count": 2183, "duration_ms": 412345678 },
  "known": { "count": 1904, "duration_ms": 360123456 },
  "count": 42,
  "genres": [
    {
      "genre": "dream pop",
      "rank": 1,
      "count": 540,
      "duration_ms": 101234567,
      "artists": [
        {
          "artist": {
            "id": "spotify-artist-id",
            "name": "Artist",
            "images": []
          },
          "count": 540,
          "duration_ms": 101234567
        }
      ]
    }
  ]
}
```

`listened` counts all the listens of the period, `known` the ones whose main artist has a genre. `count` counts all the genres of the period.

#### `GET /spotify/taste/release_years_per`

The listens of each step of the period, counted for the release year of their song: the earliest release among its versions, even when a later one was played. The songs without a known release year are left out.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (all, hour, day, week, month, year)

**Response:**

```json
[
  {
    "_id": { "year": 2026, "month": 1 },
    "years": [
      { "year": 1975, "count": 3, "duration_ms": 1800000 },
      { "year": 1994, "count": 5, "duration_ms": 900000 }
    ]
  }
]
```

With `timeSplit=all`, a single step whose `_id` is `null`.

#### `GET /spotify/taste/release_years/:year/:type`

The songs that first came out in a year, whatever version was played, or the albums released in it by their own release date, the most listened to in the period, ranked by listens or by time as the account measures them, the limit first or all of them.

**URL Parameters:**

- `year`: number - The release year
- `type`: `songs` or `albums`

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 12,
  "items": [
    {
      "id": "spotify-track-id",
      "listens": 4,
      "durationMs": 720000,
      "track": { "id": "spotify-track-id", "name": "Song" },
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

An album holds `album` and `artist`, its main one. `count` counts all the songs or albums of the year listened to in the period.

#### `GET /spotify/taste/artist_shares`

The listens of each step of the period with a listen, and its 5 main artists the most listened to, ranked by listens or by time as the account measures them. Each listen counts for its main artist only, so the shares of a step add up to its listens. An unidentified local file counts in its step but in no top, the listens of a blacklisted artist in no step.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
{
  "step": "month",
  "steps": [
    {
      "start": "2026-01-01",
      "listens": 21,
      "durationMs": 3780000,
      "artists": [
        {
          "id": "spotify-artist-id",
          "listens": 6,
          "durationMs": 1080000,
          "artist": {
            "id": "spotify-artist-id",
            "name": "Artist",
            "images": []
          }
        }
      ]
    }
  ]
}
```

The step goes by the length of the period: `day` up to 14 days, `week` up to 92 days, `month` up to 800 days, `year` past that. Up to 2 days it is `null`, without any step. `start` is the first day of the step in the time zone of the statistics, a week starting on the first day of the week of the account, Monday unless it chose Sunday.

### Habits

The days are those of the time zone of the statistics. A removed listen, or one whose main artist is blacklisted, counts in none of them.

#### `GET /spotify/habits/days`

The listens of each day of the period with a listen, and what they tell: its busiest day by listens or by time as the account measures them, its longest streak of days with a listen and the current streak.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
{
  "timezone": "Europe/Paris",
  "today": "2026-03-31",
  "from": "2026-03-01",
  "to": "2026-03-31",
  "days": [{ "day": "2026-03-05", "listens": 12, "durationMs": 2160000 }],
  "busiestDay": { "day": "2026-03-05", "listens": 12, "durationMs": 2160000 },
  "longestStreak": { "days": 4, "start": "2026-03-02", "end": "2026-03-05" },
  "currentStreak": 9,
  "periodDays": 31
}
```

`timezone` is the time zone of the statistics, `today` the day of now in it. The days of the period run from `from`, the first listen of the account or the start of the period, to `to`, today or the last day of the period, both included, and `periodDays` counts them. `longestStreak` counts only the days of the period, `currentStreak` the days in a row up to today, or up to yesterday while today has no listen, whatever the period.

#### `GET /spotify/habits/streak`

The current streak: the days in a row with a listen up to today, or up to yesterday while today has none yet, in which case `listenedToday` is `false`.

**Response:**

```json
{ "days": 9, "listenedToday": true }
```

#### `GET /spotify/habits/week`

The typical week of the period: the listens of each hour of each weekday with a listen, the weekday from 1 on Monday to 7 on Sunday. Compared with the usual week, the typical week of the whole history up to now, unless the period has none of its listens or all of them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
{
  "hours": [{ "weekday": 1, "hour": 20, "listens": 28, "durationMs": 5040000 }],
  "usual": {
    "hours": [
      {
        "weekday": 1,
        "hour": 20,
        "listens": 28,
        "expected": 12.4,
        "ratio": 2.26,
        "tooFew": false
      }
    ],
    "more": { "weekend": false, "part": "evening", "points": 12 },
    "fewer": { "weekend": true, "part": "morning", "points": -7 }
  }
}
```

The comparison counts listens only. `usual.hours` holds the 168 hours of the week, from Monday at 0. `expected` is the share of the hour in the usual week, in listens of the period. `ratio` divides the listens by it, null when chance could make the gap: it must reach twice the square root of the expected listens times the listens of a listened hour of the history, weighted by its listens, as listens come in sessions. `tooFew` tells fewer than 10 listens expected. `more` and `fewer` are the weekdays or the weekend at a part of the day that gained and lost the most points of the listening, among those whose gap is 3 points or more and more than chance, null without one.

#### `GET /spotify/habits/parts_of_day`

The morning, the afternoon, the evening and the night, each with all its listens and its 5 songs and 5 artists the most listened to, ranked as the tops rank them, with how many songs and artists it has.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
[
  {
    "part": "morning",
    "from": 5,
    "to": 11,
    "listens": 210,
    "durationMs": 37800000,
    "songs": {
      "count": 64,
      "items": [
        {
          "id": "spotify-track-id",
          "listens": 14,
          "durationMs": 2520000,
          "track": { "id": "spotify-track-id", "name": "Song" },
          "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
          "artist": {
            "id": "spotify-artist-id",
            "name": "Artist",
            "images": []
          }
        }
      ]
    },
    "artists": {
      "count": 31,
      "items": [
        {
          "id": "spotify-artist-id",
          "listens": 30,
          "durationMs": 5400000,
          "artist": {
            "id": "spotify-artist-id",
            "name": "Artist",
            "images": []
          }
        }
      ]
    }
  }
]
```

The 4 parts always come, in this order. `from` and `to` are hours, the night runs from 22 to 5.

#### `GET /spotify/habits/parts_of_day/:part/:type`

The songs or the artists of a part of the day, as `GET /spotify/habits/parts_of_day` lists them, the limit first or all of them.

**URL Parameters:**

- `part`: `morning`, `afternoon`, `evening` or `night`
- `type`: `songs` or `artists`

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 31,
  "items": [
    {
      "id": "spotify-artist-id",
      "listens": 30,
      "durationMs": 5400000,
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

#### `GET /spotify/habits/variety`

The listens of each step of the period and the different songs and artists they went to. An unidentified local file is no song and no artist, and the artists count as the tops count them, featured or not as the account ranks them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - `hour`, `day`, `week`, `month`, `year` or `all` (defaults to `day`)

**Response:**

```json
[
  {
    "_id": { "year": 2026, "month": 3, "day": 2 },
    "listens": 48,
    "songs": 35,
    "artists": 17
  }
]
```

#### `GET /spotify/habits/hooks`

The songs that hooked the account in the period, or came back: a hook is a stretch of weeks with about 2 listens a week or more, 12 at least, and a comeback one after 12 weeks without. Each counts in the period it starts in, found over the whole history. `curve` holds the listens of each week from 4 weeks before the hook to its last week.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
{
  "hooks": 7,
  "comebacks": 2,
  "clickedLate": 1,
  "averageWeeks": 5.4,
  "yearLater": { "kept": 2, "counted": 3 },
  "perStep": [
    { "step": "2026-03", "firsts": 4, "clickedLate": 1, "comebacks": 2 }
  ],
  "songs": {
    "count": 6,
    "items": [
      {
        "id": "spotify-track-id",
        "kind": "first",
        "start": "2026-03-02",
        "weeks": 6,
        "plays": 31,
        "curve": [0, 1, 0, 0, 6, 5, 4, 6, 5, 5],
        "track": { "id": "spotify-track-id", "name": "Song" },
        "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
        "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
      }
    ]
  }
}
```

`clickedLate` counts the first hooks that started 60 days or more after the first listen of their song. `yearLater` counts, among the first hooks whose year after is over, those whose song was played in the 90 days from a year after. `perStep` counts the hooks of each month of the period, `"YYYY-MM"`, or of each year, `"YYYY"`, when the period runs over more than 24 months: the first hooks, those of them that clicked late, and the comebacks. Its steps run from the first listen of the account, or the start of the period, to today, or its last day. `songs` holds the 5 songs of the hooks with the most listens, each once, by its strongest hook, and counts the songs of all of them, as `GET /spotify/discoveries/hooked` lists them.

### Discoveries

The songs and the artists first heard in the period, the artists back after a long break, the songs hooked in it, the artists dove into in it, the releases out in it, the songs first heard in it that came out years before, the exploration of each of its steps and the artists first heard in it that lasted. Each list takes an optional `limit`, the number of items to list first, and lists all of them without it. Its `count` counts them all. A removed listen, or one whose main artist is blacklisted, counts in none of them, and a blacklisted artist is listed in none.

#### `GET /spotify/discoveries/songs`

The songs first heard in the period, ranked as the tops rank them, with those by an artist credited before the period, and their listening against all the listening of the period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 42,
  "byKnownArtists": 30,
  "listened": { "listens": 310, "durationMs": 55800000 },
  "periodListened": { "listens": 1200, "durationMs": 216000000 },
  "items": [
    {
      "id": "spotify-track-id",
      "listens": 14,
      "durationMs": 2520000,
      "firstListenedOn": "2026-03-02",
      "byKnownArtist": true,
      "track": { "id": "spotify-track-id", "name": "Song" },
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`firstListenedOn` is a day of the time zone of the statistics. `listened` sums the listens of the new songs in the period, all of them, listed or not.

#### `GET /spotify/discoveries/artists`

The artists first credited on a listen in the period, as main or featured artists, ranked as the tops rank them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 12,
  "items": [
    {
      "id": "spotify-artist-id",
      "listens": 30,
      "durationMs": 5400000,
      "firstListenedOn": "2026-03-02",
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

#### `GET /spotify/discoveries/returns`

The artists played again in the period 182 days or more after their last listen, days of the time zone of the statistics, having had 10 listens at least before, ranked as the tops rank them by their listening from their first return in the period. A return counts in the period it falls in, even after a break inside the period.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 3,
  "returns": 4,
  "items": [
    {
      "id": "spotify-artist-id",
      "returns": 2,
      "backOn": "2026-03-02",
      "lastHeardOn": "2025-08-14",
      "listens": 25,
      "durationMs": 4500000,
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`count` counts the artists and `returns` their returns. `backOn` is the day of the first return of the artist in the period, `lastHeardOn` the day of the listen before it.

#### `GET /spotify/discoveries/hooked`

The songs hooked in the period, each once by its strongest hook, as `GET /spotify/habits/hooks` finds them.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 7,
  "items": [
    {
      "id": "spotify-track-id",
      "kind": "first",
      "start": "2026-03-02",
      "weeks": 6,
      "plays": 31,
      "curve": [0, 1, 0, 0, 6, 5, 4, 6, 5, 5],
      "track": { "id": "spotify-track-id", "name": "Song" },
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

#### `GET /spotify/discoveries/dives`

The artists whose deep dive starts in the period, the first or one after half a year without one, found over the whole history up to now with the rules of the page of an artist, each once by its strongest, the strongest first. A deep dive sooner after another counts nowhere. Every artist credited on a listen counts, main or featured, but unlike on their page no listen whose main artist is blacklisted. `ongoing` tells the deep dive may go on, and `curve` holds the listens of each week from 4 weeks before it to its last week.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 3,
  "items": [
    {
      "id": "spotify-artist-id",
      "kind": "first",
      "start": "2026-03-02",
      "weeks": 5,
      "plays": 48,
      "ongoing": false,
      "curve": [0, 2, 1, 0, 12, 10, 9, 8, 9],
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

#### `GET /spotify/discoveries/releases`

The albums and singles out in the period and listened in it, ranked as the tops rank them by their listening in the period. A release dated to the month or the year counts when all of it lies in the period. Compilations never count, nor a release of Various Artists or of a blacklisted artist.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 12,
  "items": [
    {
      "id": "spotify-album-id",
      "listens": 23,
      "durationMs": 4140000,
      "released": "2026-03-06",
      "delay": 2,
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`released` is the release date Spotify gives, to the day, the month (`2026-03`) or the year (`2026`). `delay` counts the days from the release to its first listen, in the time zone of the statistics, or is `null` when they are not known: a release not dated to the day, out before the first listen of the account, or first heard before it came out.

#### `GET /spotify/discoveries/late`

The songs first heard in the period that came out 5 years or more before the year of their first listen, ranked as the tops rank them. A song is as old as the earliest album of its versions, the one listened to and the ones merged into it.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 8,
  "items": [
    {
      "id": "spotify-track-id",
      "listens": 6,
      "durationMs": 1080000,
      "releaseYear": 1987,
      "yearsLater": 39,
      "firstListenedOn": "2026-03-02",
      "track": { "id": "spotify-track-id", "name": "Song" },
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`yearsLater` counts the years from the release year of the song to the year of its first listen, in the time zone of the statistics.

#### `GET /spotify/discoveries/exploration`

The exploration of each step of the period, in the time zone of the statistics: all the listening of the step and that of the songs first heard in that same step. A song first heard in an earlier step is not new again. The steps without a listen are left out. The unidentified local files count in the listening, never as new.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (hour, day, week, month, year, all)

**Response:**

```json
[
  {
    "_id": { "year": 2026, "month": 3, "day": 2 },
    "listened": { "listens": 42, "durationMs": 7560000 },
    "newListened": { "listens": 9, "durationMs": 1620000 }
  }
]
```

`_id` is `null` when the period is not split.

#### `GET /spotify/discoveries/lasting`

The artists first credited in the period and played 3 times or more up to now. Those played 3 times or more from 3 months (91 days) after their first listen lasted, the others faded from 4 months (121 days) after it, and it is too soon to tell before. Days are days of the time zone of the statistics. The lasting ones are listed, ranked as the tops rank them by their listening from 3 months after their first listen.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 6,
  "faded": 11,
  "tooSoon": 2,
  "items": [
    {
      "id": "spotify-artist-id",
      "listens": 37,
      "durationMs": 6660000,
      "firstListenedOn": "2026-03-02",
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`count` counts the lasting artists, `listens` and `durationMs` their listening from 3 months after their first listen.

### Music journey

The whole listening history told as its eras, its forgotten favorites, what was always there, the artists heard fast and the hooks of each year. No period is chosen. A list takes an optional `limit`, the number of items to list first, and lists all of them without it. Its `count` counts them all. A removed listen, or one whose main artist is blacklisted, counts in none of them, and a blacklisted artist is listed in none. Months and days are those of the time zone of the statistics.

#### `GET /spotify/journey/eras`

The stretches of 3 months or more when one artist, or one genre, clearly led the listening, in time order, between the first and the last month with a listen. A listen counts for each credited artist of its song, and for the genre most voted for its main artist only, the first of its genres, so that the genres of one artist never tie. An artist era comes with its song most played, a genre era with its 3 artists most listened to.

**Response:**

```json
{
  "today": "2026-12-18",
  "first": "2019-04",
  "last": "2026-12",
  "artists": [
    {
      "from": "2025-01",
      "to": "2025-04",
      "plays": 412,
      "total": 1630,
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] },
      "song": {
        "id": "spotify-track-id",
        "track": { "id": "spotify-track-id", "name": "Song" },
        "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
        "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
      }
    }
  ],
  "genres": [
    {
      "from": "2024-06",
      "to": "2024-11",
      "plays": 980,
      "total": 2410,
      "genre": "indie rock",
      "artists": [{ "id": "spotify-artist-id", "name": "Artist", "images": [] }]
    }
  ]
}
```

`plays` are the listens of the leader during the era, `total` all the listens of its months. `first` and `last` are null without a listen. `today` is the day of now, which tells the eras going on.

#### `GET /spotify/journey/forgotten/:items`

The songs or the artists, as `:items` says (`songs` or `artists`), with 10 listens at least and none for 3 months (91 days), 6 months (182 days) or a year (365 days) up to now, ranked as the tops rank them. An artist counts every listen that credits them.

**Query Parameters:**

- `since`: `3m`, `6m` or `1y` - The time without a listen (optional, `6m` by default)
- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 25,
  "items": [
    {
      "id": "spotify-track-id",
      "listens": 84,
      "durationMs": 15120000,
      "lastHeardOn": "2025-11-02",
      "mostIn": "2024-03",
      "track": { "id": "spotify-track-id", "name": "Song" },
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`mostIn` is the month of its most listens, the earliest of those tied. An artist comes under `artist` alone, without `track` and `album`.

#### `GET /spotify/journey/always-there/:items`

The songs or the artists, as `:items` says (`songs` or `artists`), played in 12 different months at least, the most months first, then ranked as the tops rank them.

**Query Parameters:**

- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 140,
  "items": [
    {
      "id": "spotify-artist-id",
      "months": 83,
      "listens": 356,
      "durationMs": 64080000,
      "since": "2018-08",
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`since` is the first month it was played in.

#### `GET /spotify/journey/fastest`

The artists ranked by the median number of days from the release of an album or a single that names them first to its first listen, 3 releases at least, those with more releases first when they tie. Only the releases dated to the day, out on the day of the first listen of the account or later, count, compilations never, nor a release of Various Artists or one first heard before it came out.

**Query Parameters:**

- `limit`: number - Items listed (optional, all by default)

**Response:**

```json
{
  "count": 18,
  "items": [
    {
      "id": "spotify-artist-id",
      "releases": 9,
      "medianDays": 2,
      "dayOne": 4,
      "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
    }
  ]
}
```

`dayOne` counts the releases first heard on the day they came out.

#### `GET /spotify/journey/hooks`

The 3 strongest first hooks of each year up to now, the latest year first, with their `curve` as `GET /spotify/habits/hooks` gives it. A comeback is not a first hook.

**Response:**

```json
[
  {
    "year": 2026,
    "hooks": [
      {
        "id": "spotify-track-id",
        "start": "2026-03-02",
        "weeks": 7,
        "plays": 31,
        "curve": [0, 0, 1, 0, 5, 4, 5, 4, 5, 4, 4],
        "track": { "id": "spotify-track-id", "name": "Song" },
        "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
        "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
      }
    ]
  }
]
```

### On this day

#### `GET /spotify/on-this-day`

Today's date in each earlier year with a listen of an identified song on it, the latest year first, with the listens of that day and its song listened the most, by listens or by listening time as the account ranks its tops, the one heard first that day when they tie. A removed listen, or one whose main artist is blacklisted, counts nowhere, and an unidentified local file counts in the day but is never its song: a day of them only is left out. Days are those of the time zone of the statistics, whose `timezone` comes with them: a 29 February comes back only on a 29 February.

**Response:**

```json
{
  "today": "2026-12-19",
  "timezone": "Europe/Paris",
  "years": [
    {
      "day": "2025-12-19",
      "listens": 42,
      "durationMs": 7560000,
      "song": {
        "id": "spotify-track-id",
        "listens": 6,
        "durationMs": 1080000,
        "track": { "id": "spotify-track-id", "name": "Song" },
        "album": { "id": "spotify-album-id", "name": "Album", "images": [] },
        "artist": { "id": "spotify-artist-id", "name": "Artist", "images": [] }
      }
    }
  ]
}
```

### Podcasts and audiobooks

`kind` is `podcast` or `audiobook`. Their plays come from the imports only and count in no other route but the `spoken` of the recap. One lasts 30 seconds at least, and the period keeps those that ended in it.

#### `GET /spotify/spoken/:kind`

The time played over the period, how many podcasts or audiobooks, and how many of their episodes or chapters, each counted once. `lastPlayedAt` is the end of the last play of the whole history, `null` when no import brought any.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)

**Response:**

```json
{
  "durationMs": 4500000,
  "titles": 2,
  "parts": 3,
  "lastPlayedAt": "2026-12-01T08:20:14.000Z"
}
```

#### `GET /spotify/spoken/:kind/titles`

The podcasts or the audiobooks of the period, the longest played first. `images` is empty until Spotify gives the cover, or when it has none.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Podcasts or audiobooks listed (optional, all by default)

**Response:**

```json
{
  "count": 2,
  "items": [
    { "name": "Podcast", "images": [], "durationMs": 3600000, "parts": 1 }
  ]
}
```

#### `GET /spotify/spoken/:kind/plays`

The plays of the period, the latest first, each at the time it ended.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `limit`: number - Plays listed (optional, all by default)

**Response:**

```json
{
  "count": 4,
  "items": [
    {
      "_id": "mongo-id",
      "title": "Podcast",
      "part": "Episode",
      "images": [],
      "playedAt": "2026-03-04T12:00:00.000Z",
      "playedMs": 3600000
    }
  ]
}
```

### Collaborative Features

#### `GET /spotify/collaborative/top/songs`

Get shared top songs between multiple users.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)
- `otherIds`: string[] - Array of other user IDs to compare with
- `mode`: string - Collaboration mode (intersection, union)

**Response:**

- `200`: Array of shared top songs
- `403`: `{ "code": "AFFINITY_NOT_ALLOWED" }`, an admin disabled the affinity

#### `GET /spotify/collaborative/top/albums`

Get shared top albums between multiple users.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)
- `otherIds`: string[] - Array of other user IDs to compare with
- `mode`: string - Collaboration mode (intersection, union)

**Response:**

- `200`: Array of shared top albums
- `403`: `{ "code": "AFFINITY_NOT_ALLOWED" }`, an admin disabled the affinity

#### `GET /spotify/collaborative/top/artists`

Get shared top artists between multiple users.

**Query Parameters:**

- `start`: date - Start date
- `end`: date - End date (defaults to current time)
- `timeSplit`: string - Time unit for grouping (day, week, month, year)
- `otherIds`: string[] - Array of other user IDs to compare with
- `mode`: string - Collaboration mode (intersection, union)

**Response:**

- `200`: Array of shared top artists
- `403`: `{ "code": "AFFINITY_NOT_ALLOWED" }`, an admin disabled the affinity

### Recap

A recap counts the listening of a recap year, from 1 December to the next in the stats timezone, beside the recap year before. It opens on 1 December, is generated the first time it is read and stays as it was until it is generated again.

#### `GET /spotify/recap`

A recap, as it was generated.

**Query Parameters:**

- `year`: number - The year the recap year ends in (defaults to the latest one open)

**Response:**

```json
{
  "years": [2026, 2025, 2024],
  "year": 2026,
  "generatedAt": "2026-12-18T09:12:44.512Z",
  "recap": {
    "start": "2025-11-30T23:00:00.000Z",
    "end": "2026-11-30T23:00:00.000Z",
    "rankedBy": "duration",
    "totals": {
      "listens": 10421,
      "durationMs": 1987654321,
      "songs": 2310,
      "artists": 801,
      "newSongs": 1203,
      "newArtists": 344
    },
    "previous": {
      "listens": 9120,
      "durationMs": 1712345678,
      "songs": 2004,
      "artists": 702
    },
    "tops": { "songs": [], "artists": [], "albums": [], "genres": [] },
    "knownGenreShare": 0.84,
    "months": [
      { "year": 2025, "month": 12, "listens": 842, "durationMs": 160123456 }
    ],
    "busiestDay": {
      "date": "2026-03-01",
      "listens": 120,
      "durationMs": 25200000
    },
    "longestStreak": { "days": 74, "start": "2026-01-05", "end": "2026-03-19" },
    "goldenHour": {
      "hour": 18,
      "listens": 901,
      "durationMs": 171000000,
      "share": 0.086
    },
    "discoveries": { "songs": [], "artists": [] },
    "leftTops": { "songs": [], "artists": [], "albums": [] },
    "hooks": [],
    "deepDives": [],
    "releases": [],
    "spoken": {
      "podcast": {
        "durationMs": 127920000,
        "parts": 66,
        "top": [
          {
            "name": "Podcast",
            "images": [],
            "durationMs": 111840000,
            "parts": 43
          }
        ]
      },
      "audiobook": { "durationMs": 0, "parts": 0, "top": [] }
    }
  }
}
```

- `years`: the years whose recap can be read, the latest first, from the recap year of the first listen
- `rankedBy`: `number` or `duration`, what the tops, `busiestDay` and `goldenHour` rank by, the stats measurement of the account when the recap was generated
- `tops`: the best songs, artists and albums, up to 50, like `/spotify/top/*`, each with its `previousRank` in the recap year before, `null` when it was not ranked then
- `tops.genres`: the 5 best genres, the `id` of each its name, counted for the main artist of each listen
- `knownGenreShare`: the share of the listens whose main artist has a genre
- `tops.genres` and `knownGenreShare` are missing from a recap generated before the genres were, until it is generated again
- `previous`: `null` when nothing was played in the recap year before
- `months`: the 12 months of the recap year, from December
- `busiestDay`, `longestStreak`: days as `YYYY-MM-DD` in the stats timezone
- `goldenHour`: the hour listened the most, with its `share` of the listens or of the time, as `rankedBy` says
- `discoveries`: the songs and artists first heard in the recap year and still played 30 days after their first listen, the most listened first, each with `firstListenedOn`, the day of its first listen
- `leftTops`: the songs, artists and albums of the top 10 of the recap year before that are not in `tops`, each with its `previousRank` and its `rank` in the recap year, `null` when it was not listened to
- `hooks`, `deepDives`, `releases`: all the items of the recap year, as `/spotify/discoveries/hooked`, `/spotify/discoveries/dives` and `/spotify/discoveries/releases` list them, the hooks and the deep dives that start in it, found over all the listens known when the recap was generated, those after it too
- `spoken`: the podcasts and the audiobooks of the recap year, counted in nothing else of the recap: the time played, the episodes or chapters, each counted once, and the 50 longest played, as `/spotify/spoken/:kind/titles` lists them
- `leftTops`, `hooks`, `deepDives`, `releases` and `spoken` are missing from a recap generated before they were, until it is generated again
- `{ "years": [], "underWay": 2027, "recap": null }` when no recap is open yet, `underWay` being the recap year under way, whose recap opens at its end
- `404`: `{ "code": "RECAP_NOT_OPEN" }` for a year whose recap is not open

#### `POST /spotify/recap/:year/generate`

Counts the recap of the year again, with the listens, the podcasts and the audiobooks imported since, in place of the one stored. Refused to a public link.

**Parameters:**

- `year`: The year the recap year ends in

**Response:**

- `200`: The recap, as `GET /spotify/recap` answers it
- `404`: `{ "code": "RECAP_NOT_OPEN" }` for a year whose recap is not open

## Search

#### `GET /search/:query`

Search across tracks, artists and albums.

**Parameters:**

- `query`: Search term (3-64 characters)

**Response:**

```json
{
  "artists": Artist[],
  "tracks": Track[],
  "albums": Album[]
}
```

## Artist

#### `GET /artist/:ids`

Get artist details.

**Parameters:**

- `ids`: Comma-separated artist IDs

#### `GET /artist/:id/stats`

Get artist statistics.

**Parameters:**

- `id`: Artist ID

**Response:**

```json
{
  "artist": ArtistObject,
  "firstLast": FirstLastObject,
  "total": TotalStats
}
```

Its songs and its albums are listed by `GET /artist/:id/songs` and `GET /artist/:id/albums`.

#### `GET /artist/:id/timeline`

How the artist was listened to over its whole history, in the stats timezone.

**Parameters:**

- `id`: Artist ID

**Response:**

```json
{
  "months": [
    {
      "_id": { "year": 2025, "month": 9 },
      "plays": 301,
      "durationMs": 54180000
    }
  ],
  "weekdays": [{ "_id": 1, "plays": 180, "durationMs": 32400000 }],
  "hours": [{ "_id": 15, "plays": 600, "durationMs": 108000000 }],
  "overall": { "months": [], "weekdays": [], "hours": [] },
  "today": "2026-12-17",
  "eras": [
    { "from": "2025-09", "to": "2025-12", "plays": 1221, "total": 1953 }
  ],
  "weeks": {
    "firstWeek": "2025-01-05",
    "weeks": [1, 0, 2],
    "dives": [
      {
        "kind": "first",
        "start": "2025-08-30",
        "weeks": 16,
        "plays": 1042,
        "ongoing": false
      }
    ]
  }
}
```

- `months`, `weekdays` (ISO, 1 is Monday) and `hours`: the plays and time of every listen the artist is credited on, main or featured, blacklisted ones included, like the rest of its page
- `overall`: the same for all the listening between the first and last listen of the artist
- `eras`: the stretches of at least 3 months when the artist led the listening, without the blacklisted listens and with a listen counting for each credited artist of its song (the unidentified local files and the blacklisted artists, even featured, count in the listening but never lead)
- `weeks`: the plays of each week from the one of the first listen, weeks starting on the first day of the week of the account, Monday unless it chose Sunday, and the deep dives, when the artist took a far bigger share of the listening than usual
- `{ "code": "NEVER_LISTENED" }` when the artist was never listened to

#### `GET /artist/:id/listens`

The listens of the artist, a page at a time: every one it is credited on, main or featured, blacklisted ones included, like the rest of its page.

**Parameters:**

- `id`: Artist ID

**Query Parameters:**

- `number`: number - Maximum number of listens to return (1 to 20)
- `offset`: number - Number of listens to skip
- `sort`: string - Column to sort by, `date` or `duration` (the time listened) (default `date`)
- `order`: string - Way to sort, `asc` or `desc` (default `desc`)
- `month`: string (optional) - Keeps the listens of this month, `YYYY-MM`, in the stats timezone like the months of `GET /artist/:id/timeline`

**Response:**

- `200`: Array of listens, like `GET /spotify/gethistory`

#### `GET /artist/:id/songs`

The songs of the artist, as main or featured artist, the most listened first, blacklisted listens included like the rest of its page and removed listens left out. Songs with as many listens are ranked by their id, so the first ones listed are the first ones of all.

**Parameters:**

- `id`: Artist ID

**Query Parameters:**

- `limit`: number - Songs listed (optional, all by default)

**Response:**

```json
{
  "count": 42,
  "items": [
    {
      "_id": "spotify-track-id",
      "listens": 120,
      "track": {
        "id": "spotify-track-id",
        "name": "Song",
        "album": { "id": "spotify-album-id", "name": "Album", "images": [] }
      }
    }
  ]
}
```

- `count`: all the songs, listed or not
- `listens`: the listens of the song

#### `GET /artist/:id/albums`

The albums the songs of the artist were played from, the album each listen kept after a merge, counted and ranked like `GET /artist/:id/songs`.

**Parameters:**

- `id`: Artist ID

**Query Parameters:**

- `limit`: number - Albums listed (optional, all by default)

**Response:**

```json
{
  "count": 12,
  "items": [
    {
      "_id": "spotify-album-id",
      "count": 340,
      "album": { "id": "spotify-album-id", "name": "Album", "images": [] }
    }
  ]
}
```

- `count`: all the albums, listed or not
- `listens`: the listens played from the album

#### `GET /artist/search/:query`

Search for artists by name.

**Parameters:**

- `query`: Search term (3-64 characters)

**Response:**

- `200`: Array of matching artists

#### `POST /artist/blacklist/:id`

Blacklist an artist.

#### `POST /artist/unblacklist/:id`

Remove artist from blacklist.

#### `GET /artist/:id/rank`

Get artist's ranking among all artists.

**Parameters:**

- `id`: Artist ID

**Response:**

- `200`: `{ "index": number, "windowStart": number, "results": { "id": string, "count": number }[] }`, the rank of the artist among the artists the account listened to, counted from 0, and at most 3 of them from the index `windowStart`, the artist among them. The first comes with the 2 below it, the last with the 2 above it

## Album

#### `GET /album/:ids`

Get album details.

**Parameters:**

- `ids`: Comma-separated album IDs

#### `GET /album/:id/stats`

Get album statistics.

**Parameters:**

- `id`: Album ID

**Response:**

```json
{
  "album": AlbumObject,
  "artists": Artist[],
  "firstLast": FirstLastObject,
  "tracks": [{ "track": TrackObject, "count": number, "fromAlbum": number }]
}
```

`tracks` holds the songs of the album, the most listened first, each with all its listens under `count`, wherever they were played from, and those played from the album under `fromAlbum`. A song belongs to the album when one of its versions is on the tracklist of the album, found by its ISRC when the account never played that version. The first request for an album asks Spotify for its tracklist and keeps it, waiting 3 seconds at most: until Spotify lists it, `tracks` holds the songs played from the album. `firstLast` counts only the listens played from the album.

#### `GET /album/:id/rank`

Get album's ranking among all albums.

**Parameters:**

- `id`: Album ID

**Response:**

- `200`: `{ "index": number, "windowStart": number, "results": { "id": string, "count": number }[] }`, the rank of the album among the albums the account listened to, counted from 0, and at most 3 of them from the index `windowStart`, the album among them. The first comes with the 2 below it, the last with the 2 above it

#### `GET /album/:id/timeline`

How the album was listened to over its whole history, in the stats timezone, like `GET /artist/:id/timeline`.

**Parameters:**

- `id`: Album ID

**Response:**

```json
{
  "months": [
    { "_id": { "year": 2025, "month": 9 }, "plays": 84, "durationMs": 15120000 }
  ],
  "weekdays": [{ "_id": 1, "plays": 12, "durationMs": 2160000 }],
  "hours": [{ "_id": 15, "plays": 20, "durationMs": 3600000 }],
  "overall": { "months": [], "weekdays": [], "hours": [] },
  "today": "2026-12-17",
  "weeks": { "firstWeek": "2025-01-05", "weeks": [1, 0, 2] }
}
```

- `months`, `weekdays` (ISO, 1 is Monday) and `hours`: the plays and time of the listens played from the album, like the rest of its page
- `overall`: the same for all the listening between the first and last listen of the album
- `weeks`: the plays of each week from the one of the first listen, weeks starting on the first day of the week of the account, Monday unless it chose Sunday
- `{ "code": "NEVER_LISTENED" }` when the album was never listened to

#### `GET /album/:id/listens`

The listens played from the album, a page at a time, like `GET /artist/:id/listens`.

**Parameters:**

- `id`: Album ID

**Query Parameters:** like `GET /artist/:id/listens`

**Response:**

- `200`: Array of listens, like `GET /spotify/gethistory`

## Track

#### `GET /track/:ids`

Get track details.

**Parameters:**

- `ids`: Comma-separated track IDs

#### `GET /track/:id/stats`

Get track statistics. A merged version answers with its primary version, which holds the listens of the song.

**Parameters:**

- `id`: Track ID

**Response:**

```json
{
  "track": TrackObject,
  "artist": ArtistObject,
  "album": AlbumObject,
  "bestPeriod": PeriodStats,
  "firstLast": FirstLastObject,
  "recentHistory": HistoryObject,
  "listenedAlbums": [{ "count": number, "album": AlbumObject }],
  "total": TotalStats
}
```

`album` is the album of the primary version. `recentHistory` holds the 10 latest listens, each with the album it was played from under `album`, and `listenedAlbums` the albums the song was played from with its listens from each, the most listened first. An album gone from the database stands as the album of the primary version.

#### `GET /track/:id/rank`

Get track's ranking among all tracks. A merged version answers with the rank of its primary version.

**Parameters:**

- `id`: Track ID

**Response:**

- `200`: `{ "index": number, "windowStart": number, "results": { "id": string, "count": number }[] }`, the rank of the song among the songs the account listened to, counted from 0, and at most 3 of them from the index `windowStart`, the song among them. The first comes with the 2 below it, the last with the 2 above it

#### `GET /track/:id/timeline`

How the song was listened to over its whole history, in the stats timezone, like `GET /artist/:id/timeline`. A merged version answers with its primary version, which holds the listens of the song.

**Parameters:**

- `id`: Track ID

**Response:**

```json
{
  "months": [
    { "_id": { "year": 2025, "month": 9 }, "plays": 31, "durationMs": 5580000 }
  ],
  "weekdays": [{ "_id": 1, "plays": 6, "durationMs": 1080000 }],
  "hours": [{ "_id": 15, "plays": 9, "durationMs": 1620000 }],
  "overall": { "months": [], "weekdays": [], "hours": [] },
  "today": "2026-12-17",
  "weeks": {
    "firstWeek": "2025-01-05",
    "weeks": [1, 0, 2],
    "hooks": [
      {
        "kind": "first",
        "start": "2025-08-30",
        "weeks": 6,
        "plays": 24,
        "ongoing": false
      }
    ]
  }
}
```

- `months`, `weekdays` (ISO, 1 is Monday) and `hours`: the plays and time of every listen of the song, whatever album it was played from, blacklisted ones included, like the rest of its page
- `overall`: the same for all the listening between the first and last listen of the song
- `weeks`: the plays of each week from the one of the first listen, weeks starting on the first day of the week of the account, Monday unless it chose Sunday, and the hooks, when the account played the song about twice a week or more, found as `GET /spotify/habits/hooks` finds them but with the blacklisted listens
- `{ "code": "NEVER_LISTENED" }` when the song was never listened to

#### `GET /track/:id/listens`

The listens of the song, whatever album they were played from, a page at a time, like `GET /artist/:id/listens`. A merged version answers with its primary version, which holds the listens of the song.

**Parameters:**

- `id`: Track ID

**Query Parameters:** like `GET /artist/:id/listens`

**Response:**

- `200`: Array of listens, like `GET /spotify/gethistory`

## Import

#### `POST /import/privacy`

Import privacy data. The plays of its podcasts and audiobooks are stored apart from the listens.

**Body:**

- Multipart form with files named "imports", 200 at most and 20 MB each

**Response:**

- `200`: `{ "code": "IMPORT_STARTED" }`
- `400`: `{ "code": "IMPORT_INIT_FAILED" }`, the import did not start and its files are removed
- `409`: `{ "code": "ALREADY_IMPORTING" }`, the account is importing, its files are not stored
- `500`: Error before the import started, its files are removed

#### `POST /import/full-privacy`

Import the extended streaming history, along with the files of the account data or without them, with the body and the responses of `POST /import/privacy`. Its listens are stored without a request to Spotify, which is asked for the details of their versions later. So are the plays of its podcasts and audiobooks, apart from the listens, and Spotify is asked for their covers later.

#### `POST /import/retry`

Retry a failed import, or resume a paused one, from where it stopped.

**Body:**

```json
{
  "existingStateId": string
}
```

**Response:**

- `200`: `{ "code": "IMPORT_STARTED" }`
- `400`: Invalid request or import neither failed nor paused, or `{ "code": "IMPORT_INIT_FAILED" }`, the import did not start
- `404`: Import not found
- `409`: `{ "code": "ALREADY_IMPORTING" }`, the account is importing, a paused import that has not stopped yet included
- `500`: Error before the import started

#### `POST /import/pause/:id`

Pause a running import. Marked `paused` at once, it stops before its next request to Spotify, even while it waits for the quota, and keeps its files and its place in them for `POST /import/retry`. A restart of the server leaves it paused.

**Parameters:**

- `id`: Import ID

**Response:**

- `204`: Paused
- `404`: Import not found
- `409`: `{ "code": "IMPORT_NOT_RUNNING" }`, the import is not running on this server

#### `DELETE /import/clean/:id`

Clean up a failed or paused import: its files are removed, and it can no longer be retried or resumed.

**Parameters:**

- `id`: Import ID

**Response:**

- `204`: Cleaned up, or nothing to clean up
- `404`: Import not found
- `409`: `{ "code": "IMPORT_RUNNING" }`, a paused import that has not stopped yet

#### `GET /imports`

Get the imports of the account, the latest first. Each has its `status` (`progress`, `paused`, `success`, `failure` or `failure-removed`, failed or paused before it was cleaned up) and the listens of its files it has read, `current` out of `total`. While it runs, `lookups` gives what it has looked up on Spotify since it started or resumed, the songs of the account data, `done` out of `total`, and `quotaWaitUntil` the end of a wait for the Spotify quota, or for the request budget to have room again, which `waitReason` (`quota` or `budget`) tells apart.

#### `GET /imports/awaited`

Get what the imports of the instance left to ask Spotify for: the details of `versions`, and the images of `artists`. The covers of the podcasts and audiobooks are not counted. `listens` counts those of the account, and those of them whose version has its details. `reachedAt` is when the version asked for next was last listened to, and `wait` is there while Spotify can be asked for no version, or for no artist once only artists are left.

**Response:**

- `200`: `{ "versions": number, "artists": number, "listens": { "total": number, "completed": number }, "reachedAt"?: date, "wait"?: { "until": date, "reason": "quota" | "budget" } }`

## Global Preferences

#### `GET /global/preferences`

Get global application preferences.

#### `POST /global/preferences`

Update global preferences (admin only).

**Body:**

```json
{
  "allowRegistrations": boolean?,
  "allowAffinity": boolean?,
  "requestBudget": number? // 500 at least
}
```

`requestBudget` is the requests to Spotify the instance may send over the last 24 hours, 4500 by default. The imports and the ISRC lookups spread over the day 90% of what the other requests leave of it, and wait once it is used up. The recording of the listens and the pages are never held back.

#### `GET /global/spotify-requests`

The requests the instance sent Spotify, by source, over the last hour, 24 hours and 7 days, the limits they met over the 7 days, the latest first, and the request budget (admin only). A request counts each time it is sent, a request sent again after a rate limit included.

**Response:**

```json
{
  "sources": {
    "listens" | "imports" | "isrc" | "tracklists" | "logins" | "other": { "hour": number, "day": number, "week": number }
  },
  "total": { "hour": number, "day": number, "week": number },
  "budget": { "budget": number, "used": number, "freedAt": "2026-12-17T10:00:00.000Z" | null },
  "limits": [
    {
      "kind": "rateLimited" | "quota",
      "source": string,
      "endpoint": "/albums/{id}/tracks",
      "at": "2026-12-17T09:00:00.000Z",
      "lastAt": "2026-12-17T09:04:00.000Z",
      "count": number,
      "retryAfterMs": number?,
      "until": "2026-12-17T12:00:00.000Z"?
    }
  ]
}
```

`listens` counts the recording of the listens and the artists it completes, `logins` the logins and the fresh tokens, `other` the playlists, the player and the pages. `used` counts the requests of the last 24 hours, and `freedAt` is when enough of them leave the 24 hours for the imports to resume, null while there is room. The rate limits of a source on an endpoint less than 5 minutes apart are one limit, which `count` counts.

## Account Settings

#### `POST /settings`

Update user settings.

**Body:**

```json
{
  "historyLine": boolean?,
  "preferredStatsPeriod": "day" | "week" | "month" | "year"?,
  "nbElements": number?, // 5-50
  "metricUsed": "number" | "duration"?,
  "darkMode": "follow" | "dark" | "light"?,
  "language": "follow" | "en" | "fr"?, // "follow": the browser's
  "timezone": string?,
  "dateFormat": string?,
  "firstDayOfWeek": "monday" | "sunday"?,
  "mutedNotifications": ("week" | "recap" | "service")[]?
}
```

`language` is the language of the interface, English or French, or the first of the browser's the app speaks with `follow`, the default.

`firstDayOfWeek` is the day the weeks of the statistics start on, `monday` by default.

`mutedNotifications` are the kinds of notifications the account does not want, on all its devices, none by default.

#### `POST /generate-public-token`

Generate new public access token.

#### `POST /delete-public-token`

Delete public access token.

## Notifications

The devices an account is notified on, by the push service of their browser. A public link cannot use these routes.

#### `GET /notifications/key`

Get the public key a browser needs to subscribe to its push service.

**Response:**

```json
{ "publicKey": string }
```

#### `POST /notifications/devices`

Notify the account on this device, or update it. A device already known goes to the account that sends it. Returns 204.

**Body:**

```json
{
  "endpoint": string, // of Chrome, Safari, Firefox or Edge's push service
  "keys": { "p256dh": string, "auth": string },
  "language": "en" | "fr" // used while the language of the account is "follow"
}
```

#### `POST /notifications/devices/forget`

Stop notifying the account on this device. Returns 204, even for a device it does not have.

**Body:**

```json
{ "endpoint": string }
```
