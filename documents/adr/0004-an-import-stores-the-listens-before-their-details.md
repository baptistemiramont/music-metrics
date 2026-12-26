---
status: accepted
---

# An import stores the listens before their details

The extended streaming history names the Spotify id, the title, the artist and the album of each play. An import used to store a listen only once Spotify had given its version, and years of history showed up at the pace of the request budget (ADR 0003), oldest or latest first as the files came. The listens are now stored at once with the names of the export, under albums and artists of their own until Spotify tells which ones they are, and the details are asked for apart from the import, for the versions listened to last first. An album or an artist the export only names has an id made of its name, starting with `awaited-`: once a version tells the real one, all that was credited to that name moves to it, and a homonym is told apart when the details of its own versions come.

The account data gives no Spotify id, so its songs are still searched before they are stored, but for the plays the extended history holds.

Spotify gives each endpoint a quota of its own. The tracks asked 50 at once by id were cut after some 600 of them in a day, as if each one counted, while the search answers about 700 requests a day. The details are therefore asked both ways, a version searched by its title and its artist being completed only when its own id is among the results: the first result was the version played for 3,130 of 3,391 versions already searched. The others wait for their id to be asked. The images of the artists, under a third quota, are asked for at the same time. The searches of a running import come first, as they share the quota of the search.

## Options set aside

- **The account data stored at once too**, under versions made of its titles: its songs would then have to be merged with the real versions once found, while the extended history given with it leaves it a few days of listens only.
- **The import kept, with its files read from the latest**: the last year would come first, but the rest would still wait for days, and an interrupted import would still hold hundreds of megabytes of files.
- **The details asked by id alone**: one request for 50 versions costs little of the request budget, but the quota of that endpoint would make 15,000 versions last some 25 days, with most of the budget unused.
