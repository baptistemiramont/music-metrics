import { router as historyRouter } from "./history";
import { router as statsRouter } from "./stats";
import { router as collaborativeRouter } from "./collaborative";
import { router as tasteRouter } from "./taste";
import { router as habitsRouter } from "./habits";
import { router as discoveriesRouter } from "./discoveries";
import { router as journeyRouter } from "./journey";
import { router as onThisDayRouter } from "./onThisDay";
import { router as spokenRouter } from "./spoken";
import { router as recapRouter } from "./recap";
import { router as playlistsRouter } from "./playlists";

// The routers mounted at /spotify, one for each domain, as the client splits
// its calls (services/apis there). A list rather than a router of routers, whose
// routes the test of the declared ones would not see.
export const spotifyRouters = [
  historyRouter,
  statsRouter,
  collaborativeRouter,
  tasteRouter,
  habitsRouter,
  discoveriesRouter,
  journeyRouter,
  onThisDayRouter,
  spokenRouter,
  recapRouter,
  playlistsRouter,
];
