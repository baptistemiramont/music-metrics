import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { queryToIntervalDetail } from "../../services/intervals";
import {
  GLOBAL_PREFIX,
  KEPT_PERIOD_KEY,
  openingPeriod,
} from "../../services/keptPeriod";
import {
  KEPT_TOKEN_KEY,
  openingToken,
  TOKEN_WORD,
} from "../../services/keptToken";
import { leaveLanding } from "../../services/landing";
import { keepDeviceNotified } from "../../services/notifications";
import { getAccounts } from "../../services/redux/modules/admin/thunk";
import { getSettings } from "../../services/redux/modules/settings/thunk";
import {
  setDataInterval,
  setPublicToken,
} from "../../services/redux/modules/user/reducer";
import {
  selectLanguage,
  selectPublicToken,
  selectUser,
} from "../../services/redux/modules/user/selector";
import { checkLogged } from "../../services/redux/modules/user/thunk";
import { intervalDetailToRedux } from "../../services/redux/modules/user/utils";
import { useAppDispatch } from "../../services/redux/tools";
import { SessionStorage } from "../../services/storage";

export default function Wrapper() {
  const dispatch = useAppDispatch();
  const user = useSelector(selectUser);
  const publicToken = useSelector(selectPublicToken);
  const language = useSelector(selectLanguage);
  const notifiedAccount = user && !user.isGuest ? user._id : null;
  const [query, setQuery] = useSearchParams();

  const token = openingToken(query, SessionStorage.get(KEPT_TOKEN_KEY));

  useEffect(() => {
    const opening = openingPeriod(query, SessionStorage.get(KEPT_PERIOD_KEY));
    dispatch(
      setDataInterval(
        intervalDetailToRedux(queryToIntervalDetail(opening, GLOBAL_PREFIX)),
      ),
    );
    const fieldsToDelete = [
      TOKEN_WORD,
      // Told by the server as a login completes, for landing/landing.js
      "logged-in",
      `${GLOBAL_PREFIX}type`,
      `${GLOBAL_PREFIX}start`,
      `${GLOBAL_PREFIX}end`,
      `${GLOBAL_PREFIX}name`,
    ];
    fieldsToDelete.forEach((field) => query.delete(field));
    setQuery(query);
    // Only set the interval on the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    async function init() {
      await dispatch(setPublicToken(token));
      await dispatch(checkLogged());
      await dispatch(getSettings());
    }
    if (!publicToken) {
      init().catch(console.error);
    }
  }, [dispatch, publicToken, token]);

  useEffect(() => {
    async function init() {
      await dispatch(getAccounts());
    }
    if (user) {
      leaveLanding();
      init().catch(console.error);
    }
  }, [dispatch, user]);

  useEffect(() => {
    if (notifiedAccount) {
      keepDeviceNotified(language).catch(console.error);
    }
  }, [notifiedAccount, language]);

  return null;
}
