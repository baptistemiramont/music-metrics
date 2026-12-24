import { CircularProgress } from "@mui/material";
import { useEffect } from "react";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import { logout } from "../../services/redux/modules/user/reducer";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import { forgetKeptResponses, isUnreachable } from "../../services/offline";
import {
  turnNotificationsOff,
  unsubscribeDevice,
} from "../../services/notifications";
import { LocalStorage, REMEMBER_ME_KEY } from "../../services/storage";
import { useNavigate } from "../../services/hooks/useNavigate";
import { texts } from "./texts";

export default function Logout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  useEffect(() => {
    async function dologout() {
      // While the account is still logged in: the device is its own to forget
      await turnNotificationsOff().catch(console.error);
      try {
        await api.logout();
      } catch (e) {
        console.error(e);
        // Only the server clears the login cookie, which lasts a month.
        if (isUnreachable(e)) {
          dispatch(alertMessage({ level: "error", message: texts().offline }));
          navigate("/");
          return;
        }
      }
      // Still on when the server could not forget the device above
      await unsubscribeDevice().catch(console.error);
      dispatch(logout());
      LocalStorage.delete(REMEMBER_ME_KEY);
      await forgetKeptResponses();
      navigate("/login");
    }
    dologout().catch(console.error);
  }, [navigate, dispatch]);

  return (
    <div>
      <Text element="h3" size="big">
        {texts().loggingOut}
      </Text>
      <CircularProgress />
    </div>
  );
}
