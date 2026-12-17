# Music Metrics: Domain context

What the Spotify history of an account becomes once counted: its listens, and the songs, albums and artists they count for.

## Language

**Listen**:
One play of a song by an account, at the time it was played.
_Avoid_: info, stream

**Credited artist**:
An artist that Spotify names on a song, in the order it names them.
_Avoid_: track artist

**Main artist**:
The first credited artist of a song.
_Avoid_: primary artist

**Featured artist**:
A credited artist of a song other than its main artist.
_Avoid_: guest, feat

**Blacklisted artist**:
An artist that the account asked the app to leave out of its statistics.

**Blocked artist**:
An artist that the account told Spotify not to play.

## Relationships

- A **Listen** counts for each **Credited artist** of its song, in every ranking and count of artists
- A **Listen** whose **Main artist** is a **Blacklisted artist** counts nowhere
- A **Blacklisted artist** is left out of the tops, the charts and the counts of artists, even as a **Featured artist**, but their own page still counts and ranks them
- A **Blocked artist** is still counted

## Example dialogue

> **Dev:** "A duet of two singers is played once: how many listens does the top of artists add?"
> **Expert:** "One for each singer, both are **Credited artists**. The sum of the listens of the artists can exceed the listens."

## Flagged ambiguities

- "featuring" meant a guest named after "feat." in a title, while Spotify credits a guest and a second headliner alike: resolved, a **Featured artist** is any credited artist but the first.
- "blocked" and "blacklisted" both meant an artist left aside: resolved, two concepts, a **Blocked artist** is still counted and a **Blacklisted artist** is not.
