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
import {
  LoginFailure,
  readLoginFailure,
} from "../../../services/loginFailure";

// In the format of the device: the one the user chose is only known once
// logged in.
function describeFailure(failure: LoginFailure) {
  if (failure.reason === "quota") {
    const today =
      failure.until.toDateString() === new Date().toDateString();
    const until = failure.until.toLocaleString(undefined, {
      weekday: today ? undefined : "long",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `Spotify refuses to log you in until ${until}, as the app has used up its quota.`;
  }
  return "Spotify could not log you in, try again.";
}

export default function Login() {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [params] = useSearchParams();
  const failure = useMemo(() => readLoginFailure(params), [params]);
  const [rememberMe, setRememberMe] = useState(
    LocalStorage.get(REMEMBER_ME_KEY) === "true",
  );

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
        Login
      </Text>
      <Text size="big" className={s.welcome}>
        To access your personal dashboard, please login with your account
      </Text>
      {failure && (
        <Text size="normal" className={s.failure}>
          {describeFailure(failure)}
        </Text>
      )}
      <div>
        <a className={s.link} href={getSpotifyLogUrl()}>
          Login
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
          <Text size="normal">Remember me</Text>
        </button>
      </div>
    </div>
  );
}
