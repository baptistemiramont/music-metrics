# Music Metrics: Domain context

What the Spotify history of an account becomes once counted: its listens, and the songs, albums and artists they count for.

## Language

**Listen**:
One play of a song by an account, at the time it was played.
_Avoid_: info, stream, history entry

**Song**:
A recording, the same whatever release it was played from, identified by its ISRC.
_Avoid_: track, recording

**Version**:
One release of a song on Spotify, with its own Spotify id: the single, the album track, a compilation.
_Avoid_: duplicate, secondary track

**Primary version**:
The version a song is shown and counted under, the one its listens point to once its versions are merged.
_Avoid_: canonical track, main track

**Recorded listen**:
A **Listen** the server reads from what Spotify lists as recently played, from a few seconds to some minutes after the play ended.
_Avoid_: polled listen, live listen

**Imported listen**:
A **Listen** read from an export the account asked Spotify for, at the time the play ended.
_Avoid_: exported listen, backfilled listen

**Awaited details**:
What Spotify is still to tell of a **Version**, an artist or a **Spoken title** that an import stored with the names its export gives.
_Avoid_: pending track, placeholder, incomplete version

**Spoken play**:
One play of a **Part** of a **Spoken title** by an account, for 30 seconds at least.
_Avoid_: podcast listen (a **Listen** is of a song), stream

**Spoken title**:
A podcast or an audiobook, known by the name the exports give it.
_Avoid_: show, program

**Part**:
An episode of a podcast or a chapter of an audiobook.
_Avoid_: track, item

**Removed listen**:
A **Listen** the account took out of its statistics, and can restore.
_Avoid_: deleted listen, hidden listen

**Listened album**:
The album of the version a listen was played from, which the listen keeps after a merge.
_Avoid_: played album, album context

**Tracklist**:
The **Versions** an album holds, as Spotify lists them.
_Avoid_: album tracks

**Credited artist**:
An artist that Spotify names on a **Version**, in the order it names them.
_Avoid_: track artist

**Main artist**:
The first credited artist of a **Version**.
_Avoid_: primary artist

**Featured artist**:
A credited artist of a **Version** other than its main artist.
_Avoid_: guest, feat

**Genre**:
A kind of music an artist is known for, as the MusicBrainz community votes it, or as Spotify gives it when MusicBrainz has none.
_Avoid_: tag, style

**Release**:
An album or a single, on the release date Spotify gives it, compilations and those of Various Artists left out.
_Avoid_: new music, drop

**Release year**:
The year a **Song** first came out, the earliest among the albums of its **Versions**, compilations included.
_Avoid_: release date (an album's, with its month and day), album year

**Release delay**:
The days from a **Release** to its first **Listen** as **Listened album**.
_Avoid_: time to listen, reaction time

**Musical age**:
The age, in the year a period ends, of someone who was 17 in the median **Release year** of the period's **Listens**, never under 17.
_Avoid_: taste age, music age

**Blacklisted artist**:
An artist that the account asked the app to leave out of its statistics.

**Blocked artist**:
An artist that the account told Spotify not to play.

**Rank**:
The place of an item in a top of the period, by its listens or its listening time, as the account measures them.
_Avoid_: position (its place in a list sorted by another column)

**Artist share**:
The part of the **Listens** of a step of a period, from a day to a year, that went to an artist as **Main artist**.
_Avoid_: weight, dominance

**Era**:
A stretch of at least three months when one artist, or one **Genre**, clearly led the **Listens** of the account.
_Avoid_: phase, period (the dates the statistics cover)

**Deep dive**:
A stretch of weeks when an artist took a far bigger share of the **Listens** than usual.
_Avoid_: hook (a song's, not an artist's), binge, phase

**Hook**:
A stretch of weeks when the account played a song about twice a week or more, 12 listens at least.
_Avoid_: deep dive (an artist's, not a song's), obsession, phase

**Week**:
Seven days from the first day of the week the account chose, Monday unless it chose Sunday, in the time zone of the statistics.
_Avoid_: ISO week, seven days (any seven days in a row)

**Streak**:
Days in a row with at least one **Listen** each, in the time zone of the statistics.
_Avoid_: run, chain

**Streak tier**:
How far the current **Streak** has come, from 1, 7, 30, 100, 365 or 1000 days, each tier with a bigger flame.
_Avoid_: level, badge, milestone

**Part of the day**:
The morning from 5 to 11, the afternoon from 11 to 17, the evening from 17 to 22 or the night from 22 to 5, in the time zone of the statistics.
_Avoid_: time of day (an hour), moment

**Typical week**:
The **Listens** of a period by weekday and hour, in the time zone of the statistics.
_Avoid_: heatmap, average week

**Usual week**:
The **Typical week** of the whole history up to now, the period included, that the **Typical week** of a period is compared with.
_Avoid_: normal week, habit

**Previous period**:
The stretch of time the totals of a period are compared with: for today, this week, this month or this year, the same stretch of the day, week, month or year before, up to the same date and hour; for any other period, the same length just before it.
_Avoid_: last period

**Variety**:
The number of different songs and artists of each step of a period, from an hour to a year, against its **Listens**.
_Avoid_: diversity, eclecticism

**Discovery**:
A song or an artist the account heard for the first time, in the period of its first **Listen**.
_Avoid_: new release (a song just out), find

**Late discovery**:
A **Discovery** of a song whose **Release year** is 5 years or more before the year of its first **Listen**.
_Avoid_: old song, throwback

**Lasting discovery**:
An artist **Discovery** played 3 times or more, 3 of them from 3 months after its first **Listen** at least.
_Avoid_: stuck, kept (a **Recap**'s, still played 30 days after)

**Faded discovery**:
An artist **Discovery** played 3 times or more that is still not a **Lasting discovery** 4 months after its first **Listen**.
_Avoid_: dropped, lost

**Exploration**:
The share of the listening of a step of a period, from an hour to a year, that went to songs first heard in that same step.
_Avoid_: new share, discovery rate

**Return**:
An artist played again after 182 days or more without a **Listen**, having had 10 **Listens** at least before.
_Avoid_: comeback (a **Hook**'s), dove in again (a **Deep dive**'s), rediscovery

**Forgotten favorite**:
A song or an artist with 10 **Listens** at least and none in the last 3 months, 6 months or year.
_Avoid_: lost favorite, old favorite

**Always there**:
A song or an artist with **Listens** in 12 different months at least.
_Avoid_: evergreen, loyal artist

**Recap year**:
The twelve months from one 1 December to the next, named after the year they end in, in the time zone of the statistics.
_Avoid_: year (the "this year" period, from 1 January)

**Recap**:
The listening of an account over a **Recap year**, set beside the **Recap year** before.
_Avoid_: wrapped, year in review

**Rank change**:
The places an item of a top of a **Recap** gained or lost since its **Rank** in the **Recap year** before, new when it was not listened to then.
_Avoid_: trend, mover

**Recap letter**:
The **Recap year** told in a few sentences at the end of its **Recap**, to read or to copy.
_Avoid_: summary, story, wrap-up

**On this day**:
Today's date in an earlier year, in the time zone of the statistics.
_Avoid_: anniversary, throwback, memory

**Public link**:
A link that shows the statistics of an account to anyone who opens it, without logging in.
_Avoid_: share link, guest link, public token (the secret the link carries)

**Notification**:
A message a **Notified device** shows about the finished **Week** of the account, the opening of its **Recap** or a **Service alert**.
_Avoid_: reminder, alert (a **Service alert**), message (the ones inside the app)

**Notified device**:
A browser or an installed app where an account turned the **Notifications** on.
_Avoid_: subscription, phone

**Service alert**:
A **Notification** that an import ended or failed, or that Spotify refuses the account and its listens are no longer recorded.
_Avoid_: error, warning

**Paused import**:
An import its account stopped, which keeps its place in the files and resumes from it.
_Avoid_: cancelled import, stopped import

**Request source**:
The work of the server a request to Spotify is sent for: recording the listens, an import, the ISRC lookups, a **Tracklist**, a login or a fresh token, or anything else.
_Avoid_: caller, origin

**Rate limit**:
A refusal by Spotify of a request sent too soon after others, to send again a few seconds later.
_Avoid_: throttling, 429 (also a **Quota**)

**Quota**:
A refusal by Spotify of one kind of requests of the application until a time it gives, often hours later.
_Avoid_: ban, block

**Request budget**:
The requests to Spotify an admin allows the instance over the last 24 hours, every **Request source** counted.
_Avoid_: quota (Spotify's), daily limit

## Relationships

- A **Song** has one or more **Versions**, exactly one of them its **Primary version**
- A **Listen** counts for the **Song** of its **Primary version**, and for its **Listened album**
- A **Listen** shows its **Listened album** in the history and on the page of its **Song**
- A **Song** belongs to an album when one of its **Versions** is on the album's **Tracklist**
- The songs of an album count all their **Listens**, wherever they were played from, while the album itself counts only the **Listens** whose **Listened album** it is
- Two **Versions** with the same ISRC are the same **Song**
- An **Imported listen** is the same play as a **Listen** of its **Song** stored before the import, a **Recorded listen** or one imported earlier, that follows it by less than 15 minutes or precedes it by less than a minute, and is not stored again
- A **Listen** stored before an import is the same play as one **Imported listen** at most, the closest
- The two exports hold the same play when it ended in the same minute after as long, whatever name each gives its **Song**
- An **Imported listen** of the account data, known to the minute alone, is the play of the extended streaming history that ended in that minute, of the same **Song** if there is one, and takes its **Version** and its time
- A **Listen** the extended streaming history holds takes the time it gives, and is then the same play as an **Imported listen** less than a minute apart only
- A **Spoken play** is never a **Listen**: it counts on the pages of the podcasts and of the audiobooks and apart from the **Listens** in a **Recap** only, and in no statistic of the music (ADR 0006)
- A **Spoken play** comes from an export only, as Spotify lists no podcast nor audiobook as recently played
- **Spoken titles** are ranked by the time their **Spoken plays** lasted, never by their number, as a **Part** is often played in several times
- Two **Spoken plays** of the same **Part** that overlap by more than a minute are one, the longest
- A **Listen** of a **Version** with **Awaited details** counts everywhere under the names of its export, but where the missing details are needed, as its **Release year**
- **Awaited details** are asked for the **Versions** listened to last first, and for the artists beside them, within the **Request budget** (ADR 0004)
- **Awaited details** are those of the very **Version** played, never of another one the search gives for the same title
- A **Quota** met by one way of asking for **Awaited details**, by id, by name, for the artists or for the covers of the podcasts or of the audiobooks, holds back none of the others
- The **Awaited details** are not asked by name while an import runs, whose searches come first
- A **Version** Spotify no longer has keeps its **Listens** and the names of its export
- A **Listen** counts for each **Credited artist** of the **Version** it was played from, in every ranking and count of artists, even once that version is merged
- A **Listen** whose **Main artist** is a **Blacklisted artist** counts nowhere, a **Recorded listen** and an **Imported listen** alike
- A **Removed listen** counts nowhere, not even on the pages of its song, its album or its artist
- A **Removed listen** is still the same play as an **Imported listen**, which is then not stored again
- A **Listen** counts for each **Genre** of its **Main artist**, and for no other genre
- A **Listen** counts for the **Release year** of its **Song**, whatever **Version** was played
- A **Listen** whose **Song** has no known **Release year** counts for no year, and stays out of the **Musical age**
- A **Release year** opened lists the **Songs** that first came out that year, and beside them the **Listened albums** whose own release date falls in it
- A **Listen** counts for the **Artist share** of its **Main artist** only, so the shares of a step add up to its **Listens**
- A **Blacklisted artist** is left out of the tops, the charts and the counts of artists, even as a **Featured artist**, but their own page still counts and ranks them
- A **Blocked artist** is still counted
- An item keeps its **Rank** in a top sorted by another column or narrowed by a search or a **Genre**
- The bar of an item in a top compares it with the number one of the top, the item ranked first, by the listens or the listening time its **Rank** counts, whatever the top is sorted by or narrowed to
- A list narrowed to a **Genre** keeps the songs and listens whose **Main artist** has it, the albums whose artist has it, and the artists that have it
- An **Era** belongs to exactly one artist or one **Genre**, which can have several
- An **Era** of a **Genre** counts each **Listen** for the **Genre** most voted for its **Main artist** only, never for the others
- An artist's first **Deep dive** can start one of their **Eras**
- A **Deep dive** after half a year without one is a return to the artist ("Dove in again")
- An artist's first **Deep dive** counts in the period it starts in, and so does one after half a year without one, while a sooner one counts nowhere
- A **Hook** belongs to exactly one song, which can have several
- A song's first **Hook** counts in the period it starts in, and so does a later one after 12 weeks without one ("Came back"), while a sooner one counts nowhere
- A song's first **Hook** clicked late when it starts 60 days or more after the song's first **Listen**
- A song's first **Hook** still holds a year later when the song is played in the 90 days from a year after it starts
- An artist is a **Discovery** at the first **Listen** that credits them, as **Main artist** or **Featured artist**
- A song **Discovery** is by a known artist when its **Main artist** was credited on a **Listen** before the period
- A **Recap** shows the **Discoveries** of its **Recap year** still played 30 days after their first **Listen**
- An artist **Discovery** played fewer than 3 times is neither lasting nor faded, and one that is not lasting yet is too soon to tell until 4 months after its first **Listen**
- A **Return** counts in the period its first **Listen** falls in, and an artist can have several
- A **Forgotten favorite** artist played again after 6 months or more is a **Return**
- Only a **Release** dated to the day, on the day of the first **Listen** of the account or later, has a **Release delay**
- An artist is heard fast by the median **Release delay** of the **Releases** that name them first, 3 at least
- An hour of a **Typical week** differs from the **Usual week** only when its gap is more than chance would make, counted in **Listens**
- The current **Streak** runs up to today, or up to yesterday while today has no **Listen** yet, whatever period the statistics cover
- The longest **Streak** of a period counts only the days in the period
- A total of a period is compared with its **Previous period** only when the **Previous period** has a **Listen**
- A **Listen** falls in exactly one **Recap year**
- A **Recap** opens once its **Recap year** is over, on 1 December, never before
- A **Recap** counts the **Listens** and the **Spoken plays** known when it was generated, until it is generated again
- A **Recap** tells the podcasts, and the audiobooks, only when some were played in its **Recap year**, and its **Recap letter** leaves them out
- A **Recap** keeps its whole lists as it counted them: its tops up to 50 items with their **Rank change**, the items of the top 10 of the year before that left them, its **Discoveries**, its **Hooks**, its **Deep dives**, its **Releases** and up to 50 podcasts and 50 audiobooks
- The **Releases** of a **Recap** are those out in its **Recap year** and listened to in it
- A **Recap letter** tells only what its **Recap** counted, each sentence left out when its numbers are missing
- **On this day** shows each earlier year in which a **Song** was listened to on today's date, with the **Song** listened the most that day, as the account measures it, and all the **Listens** of the day
- A tab opened from a **Public link** keeps showing its account until the tab is closed, its visitor logs out, or the account replaces or removes the link
- A **Notified device** belongs to one account, the last one logged in on it, and stops being one at its logout
- An account mutes a kind of **Notification** on all its **Notified devices** at once
- The **Notifications** of a **Week** and of a **Recap** come from 10 in the morning, in the time zone of the statistics, on the first day of the next **Week** and on 1 December, or later that same day when the server was stopped, never after
- A finished **Week** or a **Recap** without a **Listen** has no **Notification**
- The refusal of an account by Spotify is one **Service alert**, sent once a **Notified device** can receive it, until its listens are recorded again
- An import its account paused has no **Service alert**
- A **Paused import** stays paused until its account resumes it or cleans it up, even across a restart of the server, which resumes the imports it interrupted
- A request to Spotify counts for exactly one **Request source**, each time it is sent, a request sent again after a **Rate limit** included
- The requests of a **Request source** are those of the whole instance, whatever account they are sent for
- The imports and the ISRC lookups spread over the day the part of the **Request budget** the other **Request sources** leave them, and wait once it is used up, while the recording of the listens and the pages are never held back (ADR 0003)

## Example dialogue

> **Dev:** "I played the single 40 times and the album track 10 times. What does the song page show?"
> **Expert:** "One **Song** with 50 **Listens**, under its **Primary version**, the single, which has the most."
> **Dev:** "And the album page?"
> **Expert:** "The album counts only the 10 **Listens** whose **Listened album** it is. Its list of songs shows the **Song** with its 50 **Listens**, 10 of them from this album."
> **Dev:** "A duet of two singers is played once: how many listens does the top of artists add?"
> **Expert:** "One for each singer, both are **Credited artists**. The sum of the listens of the artists can exceed the listens."

> **Dev:** "Is an artist I played all of March in an **Era**?"
> **Expert:** "Not yet: an **Era** needs three months in the lead. March alone may be a **Deep dive**, if the artist took a much bigger share of your weeks than usual."

## Flagged ambiguities

- "listen" could mean a play of an episode as well as of a song: resolved, a **Listen** is of a **Song** and a **Spoken play** of a **Part**.
- "track" meant both the Spotify object and the song heard: resolved, a **Version** is the Spotify object and a **Song** is what is heard.
- "featuring" meant a guest named after "feat." in a title, while Spotify credits a guest and a second headliner alike: resolved, a **Featured artist** is any credited artist but the first.
- "blocked" and "blacklisted" both meant an artist left aside: resolved, two concepts, a **Blocked artist** is still counted and a **Blacklisted artist** is not.
- "week" could start on Sunday or Monday; resolved: a **Week** starts on the day the account chose, Monday unless it chose Sunday, for the "this week" period as for the weeks of a **Hook** or a **Deep dive**.
- "year" meant both the "this year" period, from 1 January to today, and the twelve months a recap counts: resolved, a **Recap year** runs from 1 December and is named after the year it ends in.
- "release date" meant both the date of the **Listened album** and the year a **Song** first came out: resolved, a **Release year** is the song's, and the average album release date stays the listened album's.
