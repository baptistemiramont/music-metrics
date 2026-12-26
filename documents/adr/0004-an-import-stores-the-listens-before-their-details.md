---
status: accepted
---

# An import stores the listens before their details

The extended streaming history names the Spotify id, the title, the artist and the album of each play. An import used to store a listen only once Spotify had given its version, and years of history showed up at the pace of the request budget (ADR 0003), oldest or latest first as the files came. The listens are now stored at once with the names of the export, under albums and artists of their own until Spotify tells which ones they are, and the details are asked for apart from the import, for the versions listened to last first. An album or an artist the export only names has an id made of its name, starting with `awaited-`: once a version tells the real one, all that was credited to that name moves to it, and a homonym is told apart when the details of its own versions come.

The account data gives no Spotify id, so its songs are still searched before they are stored, but for the plays the extended history holds.

## Options set aside

- **The account data stored at once too**, under versions made of its titles: its songs would then have to be merged with the real versions once found, while the extended history given with it leaves it a few days of listens only.
- **The import kept, with its files read from the latest**: the last year would come first, but the rest would still wait for days, and an interrupted import would still hold hundreds of megabytes of files.
