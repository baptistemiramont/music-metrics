import { CircularProgress } from "@mui/material";
import { ReactNode, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  selectLoaded,
  selectUnreachable,
  selectUser,
} from "../../services/redux/modules/user/selector";
import { selectAccounts } from "../../services/redux/modules/admin/selector";
import { useNavigate } from "../../services/hooks/useNavigate";
import Unreachable from "../Unreachable";

interface PrivateRouteProps {
  children: ReactNode;
}

export default function PrivateRoute({
  children,
}: PrivateRouteProps): ReactNode {
  const user = useSelector(selectUser);
  const accounts = useSelector(selectAccounts);
  const loaded = useSelector(selectLoaded);
  const unreachable = useSelector(selectUnreachable);
  const navigate = useNavigate();

  useEffect(() => {
    // Offline, the login would send to Spotify for nothing.
    if (loaded && !user && !unreachable) {
      navigate("/login");
    }
  }, [loaded, navigate, unreachable, user]);

  if (!loaded) {
    return <CircularProgress />;
  }
  if (!user && unreachable) {
    return <Unreachable />;
  }
  if (!user || !accounts || accounts.length === 0) {
    return <div />;
  }
  return children;
}
