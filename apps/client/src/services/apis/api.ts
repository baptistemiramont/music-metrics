import { accountApi } from "./account";
import { adminApi } from "./admin";
import { albumsApi } from "./albums";
import { artistsApi } from "./artists";
import { collaborativeApi } from "./collaborative";
import { discoveriesApi } from "./discoveries";
import { habitsApi } from "./habits";
import { historyApi } from "./history";
import { importsApi } from "./imports";
import { journeyApi } from "./journey";
import { notificationsApi } from "./notifications";
import { onThisDayApi } from "./onThisDay";
import { playlistsApi } from "./playlists";
import { recapApi } from "./recap";
import { searchApi } from "./search";
import { spokenApi } from "./spoken";
import { statsApi } from "./stats";
import { tasteApi } from "./taste";
import { tracksApi } from "./tracks";
import { versionsApi } from "./versions";

// Every endpoint of the server, each domain in its own module.
export const api = {
  ...accountApi,
  ...adminApi,
  ...historyApi,
  ...statsApi,
  ...albumsApi,
  ...artistsApi,
  ...tracksApi,
  ...searchApi,
  ...collaborativeApi,
  ...importsApi,
  ...playlistsApi,
  ...recapApi,
  ...tasteApi,
  ...habitsApi,
  ...discoveriesApi,
  ...journeyApi,
  ...onThisDayApi,
  ...spokenApi,
  ...notificationsApi,
  ...versionsApi,
};
