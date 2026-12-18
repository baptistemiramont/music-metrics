import { createListenerMiddleware } from "@reduxjs/toolkit";
import { detailIntervalToQuery } from "../../../intervals";
import { GLOBAL_PREFIX, KEPT_PERIOD_KEY } from "../../../keptPeriod";
import { SessionStorage } from "../../../storage";
import { logout, setDataInterval } from "./reducer";
import { fromReduxIntervalDetail } from "./utils";

export const userListeners = createListenerMiddleware();

// The tab keeps its period each time it is set, the one it opens on included,
// for a reload to open on it
userListeners.startListening({
  actionCreator: setDataInterval,
  effect: ({ payload }) => {
    const words = detailIntervalToQuery(
      fromReduxIntervalDetail(payload),
      GLOBAL_PREFIX,
    );
    SessionStorage.set(KEPT_PERIOD_KEY, new URLSearchParams(words).toString());
  },
});

// The next account to log in the tab starts on the default period
userListeners.startListening({
  actionCreator: logout,
  effect: () => SessionStorage.delete(KEPT_PERIOD_KEY),
});
