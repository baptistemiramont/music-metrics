# Frequent questions

## How can I block new registrations?

From an administrator account, set **Allow new registrations** to **NO** in the **Settings** page.

## Songs do not seem to synchronise any more

This happens when the access of the application was revoked on the Spotify account. Use the **Relog** button of the **Settings** page.

## The app cannot retrieve the global preferences

The web client does not reach the server. Check that the address in `API_ENDPOINT` answers from the device the app is open on.

## An account is in another time zone than the server

Each account can set its own in the **Settings** page, used for all its statistics. The history shows the time of the device.

## Several clients use the same server

The server only answers `CLIENT_ENDPOINT` by default, which suits almost every installation. `CORS` replaces it with a list: `origin1,origin2` allows both.
