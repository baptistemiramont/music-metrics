import { createListenerMiddleware } from "@reduxjs/toolkit";
import type { RootState } from "../..";
import * as http from "../../../apis/http";
import { detailIntervalToQuery } from "../../../intervals";
import { GLOBAL_PREFIX, KEPT_PERIOD_KEY } from "../../../keptPeriod";
import { KEPT_TOKEN_KEY } from "../../../keptToken";
import { applyLanguage } from "../../../language";
import { SessionStorage } from "../../../storage";
import { logout, setDataInterval } from "./reducer";
import { selectPublicToken } from "./selector";
import { fromReduxIntervalDetail } from "./utils";

export const userListeners = createListenerMiddleware();
const startUserListening = userListeners.startListening.withTypes<RootState>();

// The tab keeps its period each time it is set, the one it opens on included,
// for a reload to open on it
startUserListening({
  actionCreator: setDataInterval,
  effect: ({ payload }) => {
    const words = detailIntervalToQuery(
      fromReduxIntervalDetail(payload),
      GLOBAL_PREFIX,
    );
    SessionStorage.set(KEPT_PERIOD_KEY, new URLSearchParams(words).toString());
  },
});

// The next account to log in the tab starts on the default period, and the
// tab without an account speaks the language of the browser
startUserListening({
  actionCreator: logout,
  effect: () => {
    SessionStorage.delete(KEPT_PERIOD_KEY);
    applyLanguage("follow");
  },
});

// The requests carry the token of the public link the tab shows, and the tab
// keeps it each time it changes, for a reload to show the same account
startUserListening({
  predicate: (_action, current, previous) =>
    selectPublicToken(current) !== selectPublicToken(previous),
  effect: (_action, { getState }) => {
    const token = selectPublicToken(getState());
    http.setPublicToken(token);
    if (token) {
      SessionStorage.set(KEPT_TOKEN_KEY, token);
    } else {
      SessionStorage.delete(KEPT_TOKEN_KEY);
    }
  },
});
