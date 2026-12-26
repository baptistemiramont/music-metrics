import { ReactNode } from "react";
import { useSelector } from "react-redux";
import { selectSettings } from "../../services/redux/modules/settings/selector";
import FullscreenCentered from "../FullscreenCentered";
import PrivateRoute from "../PrivateRoute";
import Text from "../Text";
import { texts } from "./texts";

interface AffinityRouteProps {
  children: ReactNode;
}

// A page of the affinity, or what tells that an admin disabled it. Until the
// settings are known the page opens: the server refuses it by itself.
export default function AffinityRoute({ children }: AffinityRouteProps) {
  const settings = useSelector(selectSettings);
  const t = texts();

  return (
    <PrivateRoute>
      {settings?.allowAffinity === false ? (
        <FullscreenCentered>
          <Text element="h1" size="pagetitle">
            {t.disabled}
          </Text>
          <Text size="normal">{t.explain}</Text>
        </FullscreenCentered>
      ) : (
        children
      )}
    </PrivateRoute>
  );
}
