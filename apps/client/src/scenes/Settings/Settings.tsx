import { CircularProgress } from "@mui/material";
import { useSelector } from "react-redux";
import { Route, Routes } from "react-router-dom";
import ButtonsHeader from "../../components/ButtonsHeader";
import FullscreenCentered from "../../components/FullscreenCentered";
import Header from "../../components/Header";
import Masonry from "../../components/Masonry";
import Text from "../../components/Text";
import { api } from "../../services/apis/api";
import { sharedTexts } from "../../services/sharedTexts";
import { useConditionalAPI } from "../../services/hooks/hooks";
import { selectSettings } from "../../services/redux/modules/settings/selector";
import {
  selectIsPublic,
  selectUser,
} from "../../services/redux/modules/user/selector";
import { compact, conditionalEntry } from "../../services/tools";
import AccountInfos from "./AccountInfos";
import AllowRegistration from "./AllowRegistration";
import BlacklistArtist from "./BlacklistArtist";
import DarkMode from "./DarkMode";
import Language from "./Language";
import Notifications from "./Notifications";
import DeleteUser from "./DeleteUser";
import Importer from "./Importer";
import s from "./index.module.css";
import PublicToken from "./PublicToken";
import RelogToSpotify from "./RelogToSpotify";
import RemovedListens from "./RemovedListens";
import SetAdmin from "./SetAdmin";
import SpotifyAccountInfos from "./SpotifyAccountInfos";
import Timezone from "./Timezone";
import DateFormat from "./DateFormat";
import FirstDayOfWeek from "./FirstDayOfWeek";
import { StatMeasurement } from "./StatMeasurement";
import EnableAffinity from "./EnableAffinity";
import MergeVersions from "./MergeVersions";
import SpotifyRequests from "./SpotifyRequests";
import { texts } from "./texts";

export default function Settings() {
  const settings = useSelector(selectSettings);
  const user = useSelector(selectUser);
  const isPublic = useSelector(selectIsPublic);
  // The server answers a guest 401 here, which would send them to the login
  const [sme] = useConditionalAPI(!isPublic, api.sme);
  const t = texts().settings;

  if (!settings) {
    return (
      <FullscreenCentered>
        <CircularProgress />
        <Text element="h3" size="big">
          {t.loading}
        </Text>
      </FullscreenCentered>
    );
  }

  if (!user) {
    return null;
  }

  const tabs = compact([
    { url: "/settings/account", label: t.tabs.account },
    conditionalEntry(
      { url: "/settings/statistics", label: t.tabs.statistics },
      !isPublic,
    ),
    conditionalEntry(
      { url: "/settings/admin", label: t.tabs.admin },
      user.admin && !isPublic,
    ),
  ]);

  return (
    <div>
      <Header
        title={sharedTexts().pages.settings}
        subtitle={t.subtitle}
        hideInterval
      />
      <ButtonsHeader items={tabs} />
      <div className={s.content}>
        <Routes>
          <Route
            path="/account"
            element={
              <Masonry>
                {!isPublic && (
                  <AccountInfos
                    user={user}
                    settings={settings}
                    isPublic={isPublic}
                  />
                )}
                {sme && !isPublic && (
                  <SpotifyAccountInfos spotifyAccount={sme} />
                )}
                <DarkMode />
                {!isPublic && <Language />}
                {!isPublic && <Notifications />}
                {!isPublic && <RelogToSpotify />}
                {!isPublic && <Importer />}
                {!isPublic && <PublicToken />}
              </Masonry>
            }
          />
          <Route
            path="/admin"
            element={
              <Masonry>
                {user.admin && !isPublic && <SetAdmin />}
                {user.admin && !isPublic && <DeleteUser />}
                {user.admin && !isPublic && (
                  <AllowRegistration settings={settings} />
                )}
                {user.admin && !isPublic && (
                  <EnableAffinity settings={settings} />
                )}
                {user.admin && !isPublic && <MergeVersions />}
                {user.admin && !isPublic && <SpotifyRequests />}
              </Masonry>
            }
          />
          <Route
            path="/statistics"
            element={
              <Masonry>
                {!isPublic && <BlacklistArtist />}
                {!isPublic && <RemovedListens />}
                {!isPublic && <Timezone />}
                {!isPublic && <DateFormat />}
                {!isPublic && <FirstDayOfWeek />}
                {!isPublic && <StatMeasurement />}
              </Masonry>
            }
          />
        </Routes>
      </div>
    </div>
  );
}
