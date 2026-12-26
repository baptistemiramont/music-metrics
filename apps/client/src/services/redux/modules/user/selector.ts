import { createSelector } from "@reduxjs/toolkit";
import { NotificationKind } from "@music-metrics/contract";
import { RootState } from "../..";
import { getRawIntervalDetail, RawIntervalDetail } from "../../../intervals";
import { browserLanguages, resolveLanguage } from "../../../language";
import { fromReduxIntervalDetail } from "./utils";

const selectUserState = (state: RootState) => state.user;

export const selectLoaded = createSelector(
  selectUserState,
  (state) => state.loaded,
);
export const selectUnreachable = createSelector(
  selectUserState,
  (state) => state.unreachable,
);
export const selectUser = createSelector(
  selectUserState,
  (state) => state.user,
);

export const selectIntervalDetail = createSelector(selectUserState, (state) =>
  fromReduxIntervalDetail(state.intervalDetail),
);

export const selectRawIntervalDetail = createSelector(
  selectUserState,
  (state): RawIntervalDetail =>
    getRawIntervalDetail(
      fromReduxIntervalDetail(state.intervalDetail),
      state.user ?? undefined,
    ),
);

export const selectRawAllInterval = createSelector(
  selectUserState,
  (state): RawIntervalDetail =>
    getRawIntervalDetail(
      fromReduxIntervalDetail({ type: "userbased", index: 0 }),
      state.user ?? undefined,
    ),
);

export const selectPublicToken = createSelector(
  selectUserState,
  (state) => state.publicToken,
);
export const selectIsPublic = createSelector(selectPublicToken, (token) =>
  Boolean(token),
);
export const selectDarkMode = createSelector(
  selectUser,
  (user) => user?.settings.darkMode ?? "follow",
);
export const selectLanguageSetting = createSelector(
  selectUser,
  (user) => user?.settings.language ?? "follow",
);
// The language of the interface: a guest's, or a tab without an account,
// follows the browser
export const selectLanguage = createSelector(selectUser, (user) =>
  resolveLanguage(
    user && !user.isGuest ? user.settings.language : "follow",
    browserLanguages(),
  ),
);
export const selectTimezone = createSelector(
  selectUser,
  (user) => user?.settings.timezone ?? "follow",
);
export const selectDateFormat = createSelector(
  selectUser,
  (user) => user?.settings.dateFormat ?? "default",
);
export const selectFirstDayOfWeek = createSelector(
  selectUser,
  (user) => user?.settings.firstDayOfWeek ?? "monday",
);
export const selectStatMeasurement = createSelector(
  selectUser,
  (user) => user?.settings.metricUsed ?? "number",
);
export const selectBlacklistedArtist = (artistId: string) =>
  createSelector(selectUser, (user) =>
    Boolean(user?.settings.blacklistedArtists?.find((art) => art === artistId)),
  );
export const selectBannedArtists = createSelector(
  selectUser,
  (user) => user?.bannedArtists ?? [],
);
export const selectBannedArtist = (artistId: string) =>
  createSelector(selectBannedArtists, (banned) => banned.includes(artistId));
export const selectBlacklistedArtists = createSelector(
  selectUser,
  (user) => user?.settings.blacklistedArtists ?? [],
);
// None by default, as one list for the components that select it
const NONE_MUTED: NotificationKind[] = [];
export const selectMutedNotifications = createSelector(
  selectUser,
  (user) => user?.settings.mutedNotifications ?? NONE_MUTED,
);
