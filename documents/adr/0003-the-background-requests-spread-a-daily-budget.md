---
status: accepted
---

# The background requests spread a daily budget

The imports and the ISRC lookups waited a fixed 25 seconds between their requests, some 3500 a day, whatever else the server sent Spotify. They now share a budget of requests over the last 24 hours, 4500 unless an admin sets another, counting every request of the instance: they spread over the day 90% of what the recording of the listens and the pages leave of it, and stop once the budget is used up, until requests leave the 24 hours. The recording of the listens and the pages are never held back. The quota of Spotify is the application's, so a pace that ignores the other requests either wastes it or runs into it, and an admin who sees the requests of the day can now set what the instance may spend.

## Options set aside

- **The fixed pace kept, with an interval an admin sets**: simpler, but still blind to the recording of the listens, which grows with the accounts.
- **The budget spent as fast as Spotify answers, then a wait**: an import ends sooner, but a burst of requests is what once ran into a quota of 14 hours.
