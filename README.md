<p align="center">
  <img width="96" src="apps/client/public/icon-192.png" alt="">
</p>

# Music Metrics

[![Deploy](https://github.com/baptistemiramont/music-metrics/actions/workflows/deploy.yml/badge.svg)](https://github.com/baptistemiramont/music-metrics/actions/workflows/deploy.yml)

A self-hosted dashboard of everything you listen to on Spotify, running at [music-metrics.baptistemiramont.fr](https://music-metrics.baptistemiramont.fr).

It is a fork of [**Your Spotify**](https://github.com/Yooooomi/your_spotify) by [Yooooomi](https://github.com/Yooooomi), who wrote the application: the server that polls the Spotify API, the web client and its statistics. This fork starts from its code of July 2026 and has been modified since December 2026. Fixes that stand on their own are proposed to the original project as pull requests, the rest lives here.

# What this fork changes

**Imports that survive the Spotify quotas.** Spotify now gives personal applications a small quota, and an import of several years of history runs into it.

- An import that exceeds the quota pauses until it resets, then resumes where it stopped, without holding back the other requests.
- Tracks and albums already returned by a search are stored as they are, instead of being requested again.
- A request refused by the rate limit is sent again, instead of being rejected.
- Artists are stored without their image when the quota is exceeded, and completed later.
- An import interrupted by a restart of the server resumes by itself.
- Two different tracks played within the same minute are both kept.

**An application to install on a phone.** The client is a PWA: it installs with its own icon, opens offline with the statistics last seen online, and stays logged in across restarts of the browser for as long as `COOKIE_VALIDITY_MS` says.

**Its own deployment.** Every change to the application pushed to `master` is linted and typechecked, goes through the tests of the client, then is built on the GitHub runner and sent to a VPS over SSH, without any registry. nginx and its certificate are set up by the same workflow ([deploy.yml](.github/workflows/deploy.yml), [deploy/](deploy)).

**Dependencies kept up to date.** Dependabot follows the packages, the actions and the Docker images, and the toolchain runs on Node 26.

# Proposed to Your Spotify

Three fixes are open for review in the original project.

| Pull request | What it fixes |
| :--- | :--- |
| [#647](https://github.com/Yooooomi/your_spotify/pull/647) | Different tracks played within a minute were seen as duplicates, and dropped by the import |
| [#648](https://github.com/Yooooomi/your_spotify/pull/648) | A failed retry blocked any new import until the server restarted |
| [#649](https://github.com/Yooooomi/your_spotify/pull/649) | Searched tracks and their albums were requested again, which used up the quota sooner |

# Table of contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
  - [Using docker](#using-docker-compose)
  - [Installing locally](#installing-locally-not-recommended)
  - [Environment](#environment)
  - [Advanced CORS settings](#advanced-cors-settings)
- [Creating the Spotify application](#creating-the-spotify-application)
- [Importing past history](#importing-past-history)
  - [Supported import methods](#supported-import-methods)
    - [Privacy data](#privacy-data)
    - [Full privacy data](#full-privacy-data-recommended)
  - [Troubleshoot](#troubleshoot)
- [FAQ](#faq)
- [External guides](#external-guides)
- [Contributing](#contributing)
- [License](#license)

# Prerequisites

1. You have to own a Spotify application ID that you can create through their [dashboard](https://developer.spotify.com/dashboard/applications).
2. You need to provide the **Server** environment the **public** AND **secret** key of the application (cf. [Installation](#installation)).
3. You need to authorize the redirect URI of your server in that application.

> [Creating the Spotify application](#creating-the-spotify-application) goes through these steps.

# Installation

## Using `docker-compose`

No image of this fork is published: [docker-compose-prod.yml](docker-compose-prod.yml) builds them from the sources.

1. Clone this repository.
2. Add the keys of your Spotify application to the `environment` of the `app` service:

```yml
      SPOTIFY_PUBLIC: __your_spotify_client_id__
      SPOTIFY_SECRET: __your_spotify_secret__
```

3. Build and start the services, then open `http://127.0.0.1:3000`:

```sh
docker compose -f docker-compose-prod.yml up --build --detach
```

The images of the original project, `yooooomi/your_spotify_server` and `yooooomi/your_spotify_client`, do not contain the changes listed above. To run them, follow the [README of Your Spotify](https://github.com/Yooooomi/your_spotify#readme).

## Installing locally (not recommended)

[LOCAL_INSTALL.md](LOCAL_INSTALL.md) comes from the original project and is out of date: its commands still use yarn, while the packages are now installed with pnpm. You will still have to do the steps below.

## Environment

| Key | Default value (if any) | Description |
| :--- | :--- | :--- |
| CLIENT_ENDPOINT       | REQUIRED | The endpoint of your web application |
| API_ENDPOINT          | REQUIRED | The endpoint of your server |
| SPOTIFY_PUBLIC        | REQUIRED | The public key of your Spotify application (cf [Creating the Spotify Application](#creating-the-spotify-application)) |
| SPOTIFY_SECRET        | REQUIRED | The secret key of your Spotify application (cf [Creating the Spotify Application](#creating-the-spotify-application)) |
| TIMEZONE              | Europe/Paris | The timezone of your stats, only affects read requests since data is saved with UTC time |
| MONGO_ENDPOINT        | mongodb://mongo:27017/your_spotify | The endpoint of the Mongo database, where **mongo** is the name of your service in the compose file |
| PROMETHEUS_USERNAME             | _not defined_ | Prometheus basic auth username (see [here](apps/server/README.md#prometheus)) |
| PROMETHEUS_PASSWORD             | _not defined_ | Prometheus basic auth password |
| LOG_LEVEL             | info | The log level, debug is useful if you encounter any bugs |
| CORS                  | _not defined_ | Comma-separated list of allowed origins (not required; defaults to CLIENT_ENDPOINT) |
| COOKIE_VALIDITY_MS    | 1h | Validity time of the authentication cookie, following [this pattern](https://github.com/vercel/ms) |
| MAX_IMPORT_CACHE_SIZE | 100000 | The maximum number of elements in the cache when importing data from an outside source, more cache means fewer requests to Spotify, resulting in faster imports |
| MONGO_NO_ADMIN_RIGHTS | false | Do not ask for admin rights on the Mongo database |
| PORT                  | 8080 | The port of the server, **do not** modify if you're using docker |
| FRAME_ANCESTORS       | _not defined_ | Sites allowed to frame the website, comma separated list of URLs (`i-want-a-security-vulnerability-and-want-to-allow-all-frame-ancestors` to allow every website) |

## Advanced CORS settings

**Manually specifying CORS configuration is not required for typical deployments.**  
99.9% of users do not need to worry about this, it is handled automatically.

If your use case requires the backend to be used from multiple frontend origins, you can manually adjust the `CORS` variable.
For example, a value of `origin1,origin2` will allow `origin1` and `origin2`.

# Creating the Spotify Application

For **Music Metrics** to work you need to provide a Spotify application **public** AND **secret** to the server environment.
To do so, you need to create a **Spotify application** [here](https://developer.spotify.com/dashboard/applications).

1. Click on **Create app**.
2. Fill out all the information.
3. Set the redirect URI, corresponding to your **server** location on the internet (or your local network) adding the suffix **/oauth/spotify/callback** (**/api/oauth/spotify/callback** if using the [linuxserver](https://github.com/linuxserver/docker-your_spotify) image).
- i.e: `http://127.0.0.1:8080/oauth/spotify/callback` with the `docker-compose-prod.yml` of this repository, or `http://home.mydomain.com/your_spotify_backend/oauth/spotify/callback`
4. Check **Web API**
5. Check **I understand and agree**
6. Hit **Settings** at the top right corner
7. Copy the **public** and the **secret** key into your `docker-compose` file under the name of `SPOTIFY_PUBLIC` and `SPOTIFY_SECRET`
   respectively.
8. Once you have created your application, Spotify wants you to register the users that will be able to access the application. (You don't need to do that for the account that created the application)
   1. Click the **User Management** button
   2. Enter the required information, a name and the email the user's Spotify account has been created with.
   3. (Optional) You can **Request extension** if you do not want to register the users by hand.

# Importing past history

By default, **Music Metrics** will only retrieve data for the past 24 hours once registered. This is a technical limitation. However, you can import previous data in two ways.

The import process uses cache to limit requests to the Spotify API. By default, the cache holds 100000 elements, and the `MAX_IMPORT_CACHE_SIZE` env variable of the **server** changes it.

## Supported import methods

### Privacy data

> Takes a maximum of 5 days.
> Only gets you the last year of history.

- Request your **privacy data** at Spotify to have access to your history for the past year [here](https://www.spotify.com/us/account/privacy/).
- Head to the **Settings** page and choose the **Account data** method.
- Input your files starting with `StreamingHistoryX.json`.
- Start your import.

### Full privacy data (recommended)

> Takes a maximum of 30 days.
> Gets you the whole history since the creation of your account.

- Request your **Full privacy data** to have access to your history data since the creation of the account [here](https://www.spotify.com/us/account/privacy/).
- Head to the **Settings** page and choose the **Extended streaming history** method.
- Input your files starting with `Streaming_History_Audio_YYYY-YYYY_X.json`.
- Start your import.

## Troubleshoot

With the **Account data** method, an import fails if a request fails 10 times in a row. With the **Extended streaming history** method, a track that Spotify does not return is skipped.

Exceeding the Spotify quota only pauses an import, and the logs of the server say until when.

An import interrupted by a restart of the server resumes by itself, as long as the uploaded files are still there. They are stored in `/tmp/imports`: mount a volume on it, as [deploy/compose.yml](deploy/compose.yml) does, to keep them when the container is recreated.

A failed import can be retried in the **Settings** page. Once cleaned there, it can no longer be retried.

It is safer to import data at account creation. Though **Music Metrics** detects duplicates, some may still be inserted.

# FAQ

> How can I block new registrations?

From an admin account, go to the **Settings** page and set **Allow new registrations** to **NO**.

> Songs don't seem to synchronize anymore.

This can happen if you revoked access on your Spotify account. To re-sync the songs, go to settings and hit the **Relog** button, next to **Relog to Spotify**.

> The web application is telling me it cannot retrieve global preferences.

This means that your web application can't connect to the backend. Check that your **API_ENDPOINT** env variable is reachable from the device you're using the platform from.

> A specific user does not use the application in the same timezone as the server, how can I set a specific timezone for him?

Any user can set his proper timezone in the settings, it will be used for any computed statistics. The timezone of the device will be used for everything else, such as song history.

# External guides

- [BreadNet](https://breadnet.co.uk/your-spotify-2022) installation tutorial, for the original project

# Contributing

An issue that also happens with [Your Spotify](https://github.com/Yooooomi/your_spotify/issues) is better reported there, where its fix reaches everyone. What is specific to this fork goes into its own [issues](https://github.com/baptistemiramont/music-metrics/issues).

If the application is useful to you, consider [supporting its original author](https://www.paypal.com/donate/?hosted_button_id=BLAPT49PK9A8G).

# License

[GNU GPLv3](LICENSE), like the original project.
