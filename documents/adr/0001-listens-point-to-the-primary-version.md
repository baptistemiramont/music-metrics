---
status: accepted
---

# Listens point to the primary version of their song

The versions of a song, found by their shared ISRC, are merged by pointing their listens at the primary version: the one with the most listens, then the oldest. Every statistic that groups listens by song then counts the song once, without each query having to know about versions. The listen keeps its listened album, so album statistics read that album rather than the album of the primary version, and the version actually played can still be found from it.

## Options set aside

- **A song id stored beside the version id on each listen**: it keeps the played version, but every query that groups by song would have to switch to it, and a query that forgets would count the versions apart again.
- **Merging at read time, without touching the listens**: every statistic would resolve versions in its own pipeline, at a cost on each page.

## Consequences

- A merge is not undone from the app: the merged version keeps `mergedInto`, the listen keeps its listened album, and that is what an undo would start from.
- A new listen of a merged version is stored under the primary version from the start.
- The orphan cleanup must spare merged versions, which no listen points to anymore.

This follows the ISRC merge of [TheTastyHanuta's fork](https://github.com/TheTastyHanuta/your_spotify).
