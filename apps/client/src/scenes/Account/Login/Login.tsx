import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Checkbox } from "@mui/material";
import clsx from "clsx";
import Text from "../../../components/Text";
import { selectUser } from "../../../services/redux/modules/user/selector";
import { getSpotifyLogUrl } from "../../../services/tools";
import s from "../index.module.css";
import { LocalStorage, REMEMBER_ME_KEY } from "../../../services/storage";
import { useNavigate } from "../../../services/hooks/useNavigate";
import { LoginFailure, readLoginFailure } from "../../../services/loginFailure";
import { GETTING_STARTED } from "../../../services/repository";
import { currentLocale } from "../../../services/language";
import { texts } from "../texts";

// In the locale of the interface: the format the user chose for the dates is
// only known once logged in.
function describeFailure(failure: LoginFailure) {
  const t = texts().login;
  if (failure.reason === "quota") {
    const today = failure.until.toDateString() === new Date().toDateString();
    const until = failure.until.toLocaleString(currentLocale(), {
      weekday: today ? undefined : "long",
      hour: "2-digit",
      minute: "2-digit",
    });
    return t.quota(until);
  }
  return t[failure.reason];
}

export default function Login() {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [params] = useSearchParams();
  const failure = useMemo(() => readLoginFailure(params), [params]);
  const [rememberMe, setRememberMe] = useState(
    LocalStorage.get(REMEMBER_ME_KEY) === "true",
  );
  const t = texts().login;

  useEffect(() => {
    if (user) {
      navigate("/");
    } else if (!failure && LocalStorage.get(REMEMBER_ME_KEY) === "true") {
      window.location.href = getSpotifyLogUrl();
    }
  }, [failure, navigate, user]);

  const handleRememberMeClick = async () => {
    const newRememberMe = !rememberMe;
    setRememberMe(newRememberMe);
    if (newRememberMe) {
      LocalStorage.set(REMEMBER_ME_KEY, "true");
    } else {
      LocalStorage.delete(REMEMBER_ME_KEY);
    }
  };

  return (
    <div className={s.root}>
      <Text size="pagetitle" element="h1" className={s.title}>
        {t.title}
      </Text>
      <Text size="big" className={s.welcome}>
        {t.welcome}
      </Text>
      {failure && (
        <Text size="normal" className={s.failure}>
          {describeFailure(failure)}
          {failure.reason === "refused" && (
            <>
              {" "}
              <a href={GETTING_STARTED}>{t.hostYourOwn}</a>
            </>
          )}
        </Text>
      )}
      <div>
        <a className={s.link} href={getSpotifyLogUrl()}>
          {t.login}
        </a>
      </div>
      <div>
        <button
          type="button"
          className={clsx("no-button", s.rememberMe)}
          onClick={handleRememberMeClick}>
          <Checkbox
            checked={rememberMe}
            disableRipple
            disableTouchRipple
            disableFocusRipple
            classes={{ root: s.check }}
          />
          <Text size="normal">{t.rememberMe}</Text>
        </button>
      </div>
    </div>
  );
}
