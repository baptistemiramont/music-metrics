# Music Metrics: Domain context

What an account listened to on Spotify, and the songs, albums and artists those listens count for.

## Language

**Listen**:
One play of a song by an account, at a given time.
_Avoid_: play, info, history entry

**Song**:
A recording, the same whatever release it was played from, identified by its ISRC.
_Avoid_: track, recording

**Version**:
One release of a song on Spotify, with its own Spotify id: the single, the album track, a compilation.
_Avoid_: duplicate, secondary track

**Primary version**:
The version a song is shown and counted under, the one its listens point to once its versions are merged.
_Avoid_: canonical track, main track

**Listened album**:
The album of the version a listen was played from, which the listen keeps after a merge.
_Avoid_: played album, album context

## Relationships

- A **Song** has one or more **Versions**, exactly one of them its **Primary version**
- A **Listen** counts for the **Song** of its **Primary version**, and for its **Listened album**
- Two **Versions** with the same ISRC are the same **Song**

## Example dialogue

> **Dev:** "I played the single 40 times and the album track 10 times. What does the song page show?"
> **Expert:** "One **Song** with 50 **Listens**, under its **Primary version**, the single, which has the most."
> **Dev:** "And the album page?"
> **Expert:** "Only the 10 **Listens** whose **Listened album** is that album."

## Flagged ambiguities

- "track" meant both the Spotify object and the song heard: resolved, a **Version** is the Spotify object and a **Song** is what is heard.
