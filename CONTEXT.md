# Music Metrics: Domain context

The listening history of a Spotify account, and what it tells of the listener over time.

## Language

**Era**:
A stretch of at least three months when one artist clearly led the listening.
_Avoid_: phase, period (the dates the statistics cover)

**Deep dive**:
A stretch of weeks when an artist took a far bigger share of the listening than usual.
_Avoid_: hook (a song's, not an artist's), binge, phase

## Relationships

- An **Era** belongs to exactly one artist, who can have several
- An artist's first **Deep dive** can start one of their **Eras**
- A **Deep dive** after half a year without one is a return to the artist ("Dove in again")

## Example dialogue

> **Dev:** "Is an artist I played all of March in an **Era**?"
> **Expert:** "Not yet: an **Era** needs three months in the lead. March alone may be a **Deep dive**, if the artist took a much bigger share of your weeks than usual."

## Flagged ambiguities

- "week" could start on Sunday or Monday; resolved: on Sunday, like the "this week" period.
