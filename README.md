<div align="center">
  <img src=".github/readme/icon.svg" alt="Music Metrics icon" width="112" height="112">
  <h1>Music Metrics</h1>
  <p>
    <strong>Everything you listen to on Spotify, in numbers.</strong><br>
    A self-hosted dashboard that records your listening history and turns it into statistics, in a web app you can install.
  </p>
  <p>
    <em>A fork of <a href="https://github.com/Yooooomi/your_spotify">Your Spotify</a> by <a href="https://github.com/Yooooomi">Yooooomi</a>, who wrote the application. See <a href="#what-this-fork-changes">what this fork changes</a>.</em>
  </p>
  <p>
    <a href="https://music-metrics.baptistemiramont.fr"><strong>Open the app</strong></a>
    |
    <a href="#features">Features</a>
    |
    <a href="#what-this-fork-changes">The fork</a>
    |
    <a href="#getting-started">Getting started</a>
  </p>
  <p>
    <a href="https://github.com/baptistemiramont/music-metrics/actions/workflows/deploy.yml"><img alt="Deploy status" src="https://github.com/baptistemiramont/music-metrics/actions/workflows/deploy.yml/badge.svg"></a>
    <img alt="React" src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
    <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
    <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white">
    <img alt="Installable PWA" src="https://img.shields.io/badge/PWA-installable-000000?logo=pwa&logoColor=C6F432">
  </p>
</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.webp">
  <img alt="Music Metrics home page: songs, time and artists listened over the year, then the best artist and the best song" src=".github/readme/home-light.webp">
</picture>

## Features

- **Home**: the songs, time and artists listened over a period and how they compare with the one before, the best artist and the best song. A flame counts the days in a row with a listen, and grows from 1 day to 1000.
- **History**: every listen, the latest first, over the period or since the first one. It searches its songs and narrows to a genre, and a tap on a listen opens its song.
- **Any period**: today, this week, this month, this year, since the first listen or between two dates, applied to every page. Weeks start on Monday, or on Sunday for an account that chooses it in its settings.
- **Tops**: the most listened songs, artists and albums, by number of listens or by duration. They sort by any column, search their names and narrow to a genre, and a tap on a row opens its page. The songs become a private Spotify playlist in a tap, as do the other lists of songs: the forgotten ones and those always there, the new ones, the late discoveries and the hooked ones of the period, those of the recap and those of this day in earlier years.
- **Artist, album and song pages**: the first and last listens, the rank among the others, and the favourite months of a song.
- **An artist over time**: every month and week since the first listen, the eras when the artist led your listening, the deep dives when you played them far more than usual, and the days and hours you play them against the rest.
- **All stats**: the best artists, how listening spreads over the day and between artists, the best of each hour, the age of the albums.
- **Podcasts and audiobooks**: a page for each, apart from the music, with the time listened, the ones listened to the longest and the last plays, and a card for each in the recap of a year with some. They come from the files of a history import only, as Spotify lists none as recently played.
- **Longest sessions**: the five longest stretches of music without a break, song by song.
- **Affinity**: what several accounts of the same instance listen to in common.
- **Profile**: the whole history since the first listen, its totals, its longest streak, its musical age, its main genres and its number ones of all time. The name at the foot of the menu opens it.
- **History import**: the last year or the whole history since the creation of the account, from the files Spotify provides ([Importing past history](documents/importing.md)).
- **Share your stats** with a public link made in the settings, without giving an account.
- **Light, dark or system theme**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/screens-dark.webp">
  <img alt="Top songs, all stats and an artist page on a phone" src=".github/readme/screens-light.webp">
</picture>

The screenshots show invented artists and listens.

## What this fork changes

It starts from the code of Your Spotify of July 2026 and has been modified since December 2026. It has no version number: what runs is `main`, so the app no longer shows the version of Your Spotify nor tells of its releases.

### Living with the Spotify quotas

Spotify now gives personal applications a small quota, which an import of several years of history runs into. It once ran out for 14 hours while the listens were retrieved every 2 minutes, and no listen of that day came in until then.

- **Listens retrieved every 10 minutes**, rather than 2, for a fifth of the requests: a listen shows up to 10 minutes after it is played. Spotify returns the last 50, hours of music, so none is missed while requests go through.
- **Imports within a request budget**: the instance may send Spotify 4500 requests over the last 24 hours, a budget that admins set from **Settings → Admin**, where they also see the requests of the last hour, 24 hours and 7 days by source, and the limits Spotify answered. The imports and the ISRC lookups spread over the day 90% of what the listens and the pages leave of it, about one request every 21 seconds, and wait once it is used up. The details of years of history take one or two weeks, under the daily quotas of Spotify, and the account data alone takes days, as each of its songs is searched.
- **The import waits**: past the quota, it waits until the reset, and past the budget, until requests leave its 24 hours. The **Settings** page shows until when, and the import resumes where it stopped, without holding back the other requests.
- **Listens first, details later**: the listens of the extended streaming history show up within minutes, with the names it gives. Spotify is then asked for the rest, 50 versions at once by id and one by one by name, the latest listened to first ([ADR 0004](documents/adr/0004-an-import-stores-the-listens-before-their-details.md)).
- **Fewer requests**: the plays both exports hold are not searched, and the versions and albums a search already returned are stored as they are, instead of being requested again.
- **Artists completed later**: past the quota, they are stored without their image, which comes later, within the request budget, the latest listened to first.
- **Restarts**: an import interrupted by a restart of the server resumes by itself.
- **Login refused**: past the quota, Spotify refuses the profile a login needs. The login page says until when, instead of sending back to Spotify in a loop with **Remember me**.
- **No lost listens**: two different tracks played within the same minute are both kept, and a request refused by the rate limit is sent again.

### Local files counted

- **Under their own title**: the files added to Spotify by hand, which the account data leaves untitled, take the title of the file as long in the playlists, with a **Local** tag.
- **Not under a stranger**: they used to count for a track of Spotify named `Unknown Track`, which could top the rankings.
- **For the artist you choose**: a local artist can be linked to an artist of Spotify, whose plays theirs then add to.

### Artists blocked on Spotify tagged

- **Seen as blocked**: the artists you told Spotify not to play, which only the account data lists, read with a **Blocked** tag wherever they are named.
- **Still counted**: their plays stay in the statistics, unlike the blacklist of the app.

### Every credited artist counted

- **Each artist of a song**: a listen counts for every artist Spotify credits on the song, not only the first one, in the tops, the ranks, the home page, the charts and the affinity. A duet counts for both singers.
- **A page for the featured artists**: an artist heard only as featured has their statistics, instead of a page saying they were never listened to, and the page of an artist tells how many of their listens feature them.
- **The blacklist still holds**: a blacklisted artist is left out of the tops, the home page, the charts and the affinity, even as featured, while the songs of others they are on still count for their main artist. Their own page still counts and ranks them, as before.

### An app on the phone

- **Installable**, with its own name, icon and colours.
- **Opens on its logo**: on a phone, where the sider and its logo give way to the tab bar, the logo draws itself as the app loads, once a session.
- **Works offline**: it opens with the statistics last seen online, and says when they date from.
- **Notifications**: turned on for each device in the settings, they tell the listens of the finished week and its top artist, the opening of the recap on 1 December, the end of an import, and when Spotify refuses the account and its listens are no longer recorded. Each kind can be turned off. They need the app served over HTTPS and, on an iPhone, added to the home screen. The server makes the keys it signs them with, so there is nothing to configure.
- **Tells of a new version**: left open, as an installed app often is for days, it offers to reload once a new version is out.
- **Stays logged in** when the browser restarts, for as long as `COOKIE_VALIDITY_MS` says.

### Its own look

- **Softer themes**: a dark grey instead of black, a light grey instead of white, and rounded cards.
- **One accent**, the citron of the logo, which turns olive on the light theme to stay readable.
- **The period in a single menu**, with the dates each choice covers.

### From TheTastyHanuta's fork

[TheTastyHanuta's fork](https://github.com/TheTastyHanuta/your_spotify) of Your Spotify adds statistics and fixes of its own. Some of them are taken here, adapted to this fork:

- **A song counted once**: its single, its album track and its compilations share an ISRC, and count as one song with all their listens. New listens join the song as they come, and an album page counts the listens played from that album. Its list of songs counts all their listens, with those played from the album apart, and finds the songs only ever played from a single by the ISRC of each version on its tracklist, which Spotify is asked for once, on the first view of the album. Admins merge the versions stored before from **Settings → Admin**, after looking at the songs it will merge. Spotify is asked about 50 versions at once, in the request budget of the imports, where the fork asks about them one by one.
- **Requests to Spotify counted**: as in the fork, the requests of the last 24 hours count against a budget that admins set, which the imports and the ISRC lookups spread over the day ([ADR 0003](documents/adr/0003-the-background-requests-spread-a-daily-budget.md)). Admins see the requests by source over the last hour, 24 hours and 7 days, and the limits Spotify answered over the 7 days, without the fork's chart nor its slowdown after a limit.
- **Imports paused and followed**: the **Settings** page pauses an import and resumes it where it stopped, and shows its share done, how far it has looked up its songs on Spotify, the share of the listens whose details came, and until when it waits for the quota or the request budget.
- **Eras and deep dives**: an artist's page shows the months they led your listening, and the weeks you played them far more than usual.
- **Genres from MusicBrainz**: Spotify gives no genres to apps in development mode, so the server asks [MusicBrainz](https://musicbrainz.org) for the ones its community votes for, in the background, one request a second. Found by the Spotify link of each artist, they take the place of the genres Spotify gave, which stay for the artists MusicBrainz has none for, and the recap ranks them by the main artist of each listen.
- **Taste**: a page beside **All stats** ranks the genres of the period with their artists the most listened to, and counts the listens by the year their song first came out, its single even when it was played from a later compilation. The median of those years gives a musical age, the age of someone who was 17 then, followed over the period with the share of each decade.
- **Imports without duplicates**: a play of an export already stored, recorded by the server or imported before, is left out, even when Spotify listed it up to 15 minutes after the play ended, as the fork measured on a year of listens. A song played on repeat keeps the plays the server missed.
- **Removed listens**: a listen of the history, or a selection of them, can be removed from the statistics, with a moment to undo it. It then counts nowhere, not even on the pages of its song, its album or its artist, and stays known so that an import does not add it again. The settings list the removed listens, to restore them one at a time or all at once.

### Proposed to Your Spotify

The fixes that stand on their own are proposed to the original project, where they reach everyone. These are open for review:

| Pull request | What it fixes |
| --- | --- |
| [#647](https://github.com/Yooooomi/your_spotify/pull/647) | Different tracks played within a minute were seen as duplicates, and dropped by the import |
| [#648](https://github.com/Yooooomi/your_spotify/pull/648) | A failed retry blocked any new import until the server restarted |
| [#649](https://github.com/Yooooomi/your_spotify/pull/649) | Searched tracks and their albums were requested again, which used up the quota sooner |

## Tech stack

| Area | Tools |
| --- | --- |
| Interface | [React](https://react.dev), [Redux Toolkit](https://redux-toolkit.js.org), [React Router](https://reactrouter.com), [MUI](https://mui.com), [Recharts](https://recharts.org) |
| Server | [Node.js](https://nodejs.org), [Express](https://expressjs.com), [Zod](https://zod.dev) |
| Data | [MongoDB](https://www.mongodb.com), [Mongoose](https://mongoosejs.com), the [Spotify Web API](https://developer.spotify.com/documentation/web-api) |
| Build | [Rsbuild](https://rsbuild.rs), [pnpm](https://pnpm.io) monorepo |
| Quality | [TypeScript](https://www.typescriptlang.org), [Oxlint](https://oxc.rs), the Node.js test runner, Dependabot |
| Monitoring | [Prometheus](https://prometheus.io) metrics |
| Delivery | GitHub Actions, Docker Compose, nginx |

## Getting started

The app runs in Docker, beside its MongoDB database. No image is published: they are built from the sources, as those of the original project do not contain the changes above.

Requirements: Docker with Compose, and a Spotify account.

1. Create an application in the [Spotify dashboard](https://developer.spotify.com/dashboard/applications):

    - check **Web API**;
    - set its redirect URI to `http://127.0.0.1:8080/oauth/spotify/callback`, the address of the server followed by `/oauth/spotify/callback`;
    - in **User Management**, add the Spotify accounts that will use the app. The one that created the application does not need it.

2. Clone this repository, then write the two keys of the application in a `.env` file at its root, which git ignores:

    ```sh
    SPOTIFY_PUBLIC=__your_spotify_client_id__
    SPOTIFY_SECRET=__your_spotify_secret__
    ```

3. Build and start the services of [`compose.yaml`](compose.yaml):

    ```sh
    docker compose up --build --detach
    ```

    The app runs at [http://127.0.0.1:3000](http://127.0.0.1:3000). The first account to log in is the administrator.

Spotify only gives the listens of the last 24 hours: [import your history](documents/importing.md) to get the earlier ones.

### Configuration

The server reads these variables, except `FRAME_ANCESTORS`, `GOOGLE_SITE_VERIFICATION` and `LANDING_URL`, which the web client reads along with `API_ENDPOINT`. They go in the `.env` file, where `compose.yaml` finds them. When it leaves out `API_ENDPOINT` and `CLIENT_ENDPOINT`, they are `http://127.0.0.1:8080` and `http://127.0.0.1:3000`:

| Variable | Default | Description |
| --- | --- | --- |
| `API_ENDPOINT` | required | Address of the server |
| `CLIENT_ENDPOINT` | required | Address of the web client |
| `SPOTIFY_PUBLIC`, `SPOTIFY_SECRET` | required | Keys of the Spotify application |
| `TIMEZONE` | `Europe/Paris` | Time zone of the statistics, which each account can change in its settings |
| `COOKIE_VALIDITY_MS` | `1h` | How long a login lasts, in the format of [ms](https://github.com/vercel/ms) |
| `MAX_IMPORT_CACHE_SIZE` | `100000` | Elements an import keeps in memory. More of them means fewer requests to Spotify |
| `MONGO_ENDPOINT` | `mongodb://mongo:27017/your_spotify` | Address of the database |
| `MONGO_NO_ADMIN_RIGHTS` | `false` | Do not ask for admin rights on the database |
| `PORT` | `8080` | Port of the server, to leave as it is in Docker |
| `CORS` | `CLIENT_ENDPOINT` | Origins allowed to call the server, separated by commas. Only needed with several clients |
| `FRAME_ANCESTORS` | none | Sites allowed to frame the app, separated by commas |
| `GOOGLE_SITE_VERIFICATION` | none | Token of the HTML tag that proves to Google Search Console that the site is yours |
| `LANDING_URL` | none | Address of the web client, to show a page that presents the app to visitors and search engines. Without it, they get the login |
| `LOG_LEVEL` | `info` | `debug` helps to understand an issue |
| `PROMETHEUS_USERNAME`, `PROMETHEUS_PASSWORD` | none | Credentials of the [metrics](apps/server/README.md#prometheus) |

### Development

```sh
docker compose -f compose.dev.yaml up --build
```

Starts the client and the server with the same `.env`, reloading the sources as they change, and the database on `127.0.0.1:27017`. [`compose.dev.yaml`](compose.dev.yaml) extends the services of `compose.yaml`, and the [`Dockerfile`](Dockerfile) builds the images of both.

### Checks

With Node.js 26 and pnpm 10, `pnpm install` then:

| Command | Description |
| --- | --- |
| `pnpm --recursive typecheck` | TypeScript over the client, the server and their contract |
| `pnpm --recursive test` | The tests of the client and the server |
| `pnpm --filter @music-metrics/client build` | Production build of the client, and of the server with `@music-metrics/server` |

The tests of the queries of the server fill the MongoDB database that `MONGO_TEST_ENDPOINT` names, and drop it once done: `mongodb://127.0.0.1:27017/music-metrics-test` beside the development compose, never the database of the app. Without it, they are skipped.

### Screenshots

```sh
pnpm --filter @music-metrics/dev screenshots
```

Takes the screenshots of this readme and of the landing page again, in light and dark, on invented artists and listens. It builds the app, fills a disposable MongoDB in Docker, starts the server logged in without Spotify and shoots its pages with Chrome, or the browser at `CHROME_PATH`.

## Project structure

```text
apps/client/       Web client: pages in src/scenes, service worker in public/, landing page in landing/
apps/server/       API, Spotify polling and imports
apps/contract/     Answers of the API, the types the server and the client share
apps/dev/          TypeScript, Oxlint and Oxfmt configuration shared by all, screenshots of the readme and the landing page
deploy/            Production services, nginx site, Docker daemon and their installation
documents/         Importing past history, frequent questions, decisions in adr/
.github/           Checks, deployment and Dependabot
CONTEXT.md         Words of the domain: listen, song, version
compose.yaml       Self-hosting from the sources
compose.dev.yaml   Development, extending compose.yaml
Dockerfile         Images of the server and the web client, for development and production
```

## Deployment

Every pull request is linted, typechecked and goes through the tests. So does every change of the application pushed to `main`, which is then deployed:

- The two images are built on the GitHub runner, which spares the server, and sent to it over SSH, without any registry.
- The server's host key is checked against the `SERVER_HOST_KEY` secret, and the workflow gets a read-only token and actions pinned to a commit.
- [`install-site.sh`](deploy/install-site.sh) sets up the [nginx site](deploy/site.nginx) and its certificate. A site nginx refuses is rolled back, and the deployment fails.
- [`install-docker-daemon.sh`](deploy/install-docker-daemon.sh) configures the [Docker daemon](deploy/docker-daemon.json) that every project on the server shares: at most 30 MB of logs for each container, and containers that keep running while Docker restarts. The services of this app set the same log limit themselves.
- The database outlives deployments, and an import in progress resumes after them.

## Documentation

- [Importing past history](documents/importing.md): the two methods, and what to do when an import stops
- [Frequent questions](documents/faq.md)
- [API routes and Prometheus metrics](apps/server/README.md)
- [Words of the domain](CONTEXT.md): a listen, a song and its versions
- [Decisions](documents/adr/): why they were taken, for the ones that are hard to undo

An issue that also happens with Your Spotify is better reported [there](https://github.com/Yooooomi/your_spotify/issues), where its fix reaches everyone. What is specific to this fork goes into its own [issues](https://github.com/baptistemiramont/music-metrics/issues).

## Credits

- [Your Spotify](https://github.com/Yooooomi/your_spotify), by [Yooooomi](https://github.com/Yooooomi) and [its contributors](https://github.com/Yooooomi/your_spotify/graphs/contributors). If the app is useful to you, consider [supporting its author](https://www.paypal.com/donate/?hosted_button_id=BLAPT49PK9A8G).
- [TheTastyHanuta's fork](https://github.com/TheTastyHanuta/your_spotify) of Your Spotify, by [TheTastyHanuta](https://github.com/TheTastyHanuta), from which [some features](#from-thetastyhanutas-fork) are taken.
- [IBM Plex](https://github.com/IBM/plex) Mono and Sans typefaces by IBM, under the SIL Open Font License (licences of [Mono](apps/client/public/fonts/IBM-Plex-Mono-LICENSE.txt) and [Sans](apps/client/public/fonts/IBM-Plex-Sans-LICENSE.txt)).

## Licence

The code is released under the [GNU GPLv3](LICENSE), like the original project.

Music Metrics is an independent project. It is not affiliated with, endorsed by, or associated with Spotify.

---

<p align="center">Forked by <a href="https://baptistemiramont.fr">Baptiste Miramont</a></p>
