---
status: accepted
---

# The landing page is written at build, beside the app

A visitor without an account gets a page that presents the app, in English at `/` and in French at `/fr`. It is plain HTML, written at build into a copy of `index.html` for each language, with its styles in its head: it reads at once, by a search engine or a link preview too, without the scripts of the app. The app loads under it, hidden. A script in the head decides before the first paint: a device that knows an account skips the page and opens on the home.

Only an instance that gives its address in `LANDING_URL` shows it. The others keep the login, so that the same page is not found under many addresses, and a private instance does not present itself to those who already use it.

## Options set aside

- **A page of the app, in React**: written like the others, but empty until the scripts run, and most link previews and some search engines run none.
- **nginx choosing between two pages by the login cookie**: the cookie is `SameSite=Strict`, so a browser leaves it out when it comes from a link on another site or back from the login of Spotify. The service worker also keeps the page of `/` for every address offline.
- **A site of its own**: nothing to choose, but one more address and one more deployment for a single page.

## Consequences

- The page is not shown by the development server: it takes a build, as the image of the client makes.
- Its texts are a typed dictionary like those of the app ([ADR 0002](0002-the-interface-texts-live-in-typed-dictionaries.md)), read at build rather than by the browser.
- Its screenshots are taken again with those of the readme, by the same command.
