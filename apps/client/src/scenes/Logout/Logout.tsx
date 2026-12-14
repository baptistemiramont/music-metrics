import { CircularProgress } from "@mui/material";
import { useEffect } from "react";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import { logout } from "../../services/redux/modules/user/reducer";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import { forgetKeptResponses, isUnreachable } from "../../services/offline";
import { LocalStorage, REMEMBER_ME_KEY } from "../../services/storage";
import { useNavigate } from "../../services/hooks/useNavigate";

export default function Logout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  useEffect(() => {
    async function dologout() {
      try {
        await api.logout();
      } catch (e) {
        console.error(e);
        // Only the server clears the login cookie, which lasts a month.
        if (isUnreachable(e)) {
          dispatch(
            alertMessage({
              level: "error",
              message: "You need a connection to log out",
            }),
          );
          navigate("/");
          return;
        }
      }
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
        You are being logged out
      </Text>
      <CircularProgress />
    </div>
  );
}
