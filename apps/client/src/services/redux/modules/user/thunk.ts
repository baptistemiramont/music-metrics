import { Account, DarkModeType } from "@music-metrics/contract";
import { api } from "../../../apis/api";
import { DateFormatter } from "../../../date";
import { recognizedToken } from "../../../keptToken";
import { applyLanguage } from "../../../language";
import { applyFirstDayOfWeek } from "../../../week";
import {
  answeredFromKept,
  isUnreachable,
  keepResponsesOf,
} from "../../../offline";
import { myAsyncThunk } from "../../tools";
import { texts } from "../../texts";
import { alertMessage } from "../message/reducer";
import { selectIsPublic, selectPublicToken } from "./selector";

export const checkLogged = myAsyncThunk<Account | null, void>(
  "@user/checklogged",
  async (_, tapi) => {
    try {
      const { data } = await api.me();
      if (data.status) {
        // The server does not say whether the account is the one of the link
        // the tab shows: the reducer decides it the same way, once answered
        const sent = selectPublicToken(tapi.getState());
        // The weeks of the statistics, the account's on its public link too
        applyFirstDayOfWeek(data.user.settings.firstDayOfWeek);
        if (recognizedToken(sent, data.user) !== null) {
          DateFormatter.setCurrentUsedDateFormat("default");
          applyLanguage("follow");
        } else {
          DateFormatter.setCurrentUsedDateFormat(data.user.settings.dateFormat);
          applyLanguage(data.user.settings.language);
        }
        if (!answeredFromKept()) {
          await keepResponsesOf(data.user._id);
        }
        return data.user;
      }
      if (answeredFromKept()) {
        // Logged out when last online: the login would only send to Spotify,
        // out of reach.
        throw new Error("The server cannot be reached");
      }
      return null;
    } catch (e) {
      console.error(e);
      if (isUnreachable(e) || answeredFromKept()) {
        throw e;
      }
    }
    return null;
  },
);

export const changeUsername = myAsyncThunk<void, string>(
  "@user/change-username",
  async (newName, tapi) => {
    try {
      await api.rename(newName);
      tapi.dispatch(
        alertMessage({
          level: "success",
          message: texts().user.renamed(newName),
        }),
      );
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().user.notRenamed(newName),
        }),
      );
      throw e;
    }
  },
);

export const generateNewPublicToken = myAsyncThunk<string, void>(
  "@user/generate-public-token",
  async (_, tapi) => {
    try {
      const { data: token } = await api.generatePublicToken();
      return token;
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().user.tokenNotGenerated,
        }),
      );
      throw e;
    }
  },
);

export const deletePublicToken = myAsyncThunk<string, void>(
  "@user/delete-public-token",
  async (_, tapi) => {
    try {
      const { data: token } = await api.deletePublicToken();
      return token;
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().user.tokenNotDeleted }),
      );
      throw e;
    }
  },
);

export const setDarkMode = myAsyncThunk<void, DarkModeType>(
  "@user/set-dark-mode",
  async (payload, tapi) => {
    const isPublic = selectIsPublic(tapi.getState());

    try {
      if (!isPublic) {
        await api.setSetting("darkMode", payload);
      }
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().user.darkModeNotSaved,
        }),
      );
      throw e;
    }
  },
);

export const playTrack = myAsyncThunk<void, string>(
  "@user/play-track",
  async (payload, tapi) => {
    try {
      await api.play(payload);
    } catch (e: any) {
      const code = e?.response?.data?.code;
      if (code === "NO_ACTIVE_DEVICE") {
        tapi.dispatch(
          alertMessage({ level: "info", message: texts().user.noActivePlayer }),
        );
      } else if (code === "PREMIUM_REQUIRED") {
        tapi.dispatch(
          alertMessage({
            level: "error",
            message: texts().user.premiumRequired,
          }),
        );
      } else {
        console.error(e);
        tapi.dispatch(
          alertMessage({ level: "error", message: texts().user.notPlayed }),
        );
      }
    }
  },
);

export const blacklistArtist = myAsyncThunk<void, string>(
  "@user/blacklist-artist",
  async (payload, tapi) => {
    try {
      await api.blacklistArtist(payload);
      await tapi.dispatch(checkLogged());
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().user.notBlacklisted }),
      );
    }
  },
);

export const unblacklistArtist = myAsyncThunk<void, string>(
  "@user/unblacklist-artist",
  async (payload, tapi) => {
    try {
      await api.unblacklistArtist(payload);
      await tapi.dispatch(checkLogged());
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().user.notUnblacklisted,
        }),
      );
    }
  },
);
