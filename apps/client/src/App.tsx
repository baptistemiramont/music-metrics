import { Fragment, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useMediaQuery } from "@mui/material";
import { ThemeProvider } from "@mui/system";
import { useSelector } from "react-redux";
import Layout from "./components/Layout";
import Message from "./components/Message";
import UpdateBanner from "./components/UpdateBanner";
import PrivateRoute from "./components/PrivateRoute";
import Wrapper from "./components/Wrapper";
import Login from "./scenes/Account/Login";
import AllStats from "./scenes/AllStats";
import Discoveries from "./scenes/Discoveries";
import Journey from "./scenes/Journey";
import OnThisDay from "./scenes/OnThisDay";
import Profile from "./scenes/Profile";
import Habits from "./scenes/Habits";
import ArtistStats from "./scenes/ArtistStats";
import History from "./scenes/History";
import ItemHistory from "./scenes/History/ItemHistory";
import Home from "./scenes/Home";
import Logout from "./scenes/Logout";
import Recap from "./scenes/Recap";
import Settings from "./scenes/Settings";
import Taste from "./scenes/Taste";
import Albums from "./scenes/Tops/Albums";
import Artists from "./scenes/Tops/Artists";
import Songs from "./scenes/Tops/Songs";
import CollaborativeSongs from "./scenes/Collaborative/Affinity/Songs";
import CollaborativeAlbums from "./scenes/Collaborative/Affinity/Albums";
import CollaborativeArtists from "./scenes/Collaborative/Affinity/Artists";
import RegistrationsDisabled from "./scenes/Error/RegistrationsDisabled";
import Affinity from "./scenes/Collaborative/Affinity";
import { paintThemeColor, useTheme } from "./services/theme";
import {
  selectDarkMode,
  selectLanguage,
  selectLoaded,
  selectUser,
} from "./services/redux/modules/user/selector";
import { selectAccounts } from "./services/redux/modules/admin/selector";
import PlaylistDialog from "./components/PlaylistDialog";
import TrackStats from "./scenes/TrackStats";
import LongestSessions from "./scenes/LongestSessions";
import AlbumStats from "./scenes/AlbumStats";
import Benchmarks from "./scenes/Benchmarks";
import ApiEndpointSetToFronted from "./scenes/Error/ApiEndpointSetToFronted";
import { introPlays, useIntro } from "./services/intro";
import { useDetectPointerType } from "./services/pointer";
import { ShortcutsContextProvider } from "./services/shortcuts";
import "./App.css";

function App() {
  const dark = useSelector(selectDarkMode);
  const language = useSelector(selectLanguage);
  const loaded = useSelector(selectLoaded);
  const user = useSelector(selectUser);
  const accounts = useSelector(selectAccounts);
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const theme = useTheme();

  useDetectPointerType();

  useEffect(() => {
    const isDark = dark === "dark" || (dark === "follow" && prefersDarkMode);
    document.body.setAttribute("class", isDark ? "dark-vars" : "light-vars");
    // The scrollbars, and the status bar of the installed app, follow the
    // setting rather than the system. The intro keeps the bars on its dark
    // until it leaves.
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
    if (!introPlays()) {
      paintThemeColor();
    }
  }, [dark, prefersDarkMode]);

  // The page shows once the account is known, and its accounts too when it
  // is logged in (PrivateRoute.tsx)
  useIntro(loaded && (user === null || accounts.length > 0));

  return (
    <ShortcutsContextProvider>
      <ThemeProvider theme={theme}>
        <div className="app">
          <BrowserRouter>
            <Wrapper />
            {/* Shown again from scratch in another language, every text
                read anew */}
            <Fragment key={language}>
              <Message />
              <UpdateBanner />
              <PlaylistDialog />
              <Layout>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <PrivateRoute>
                        <Home />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/recap"
                    element={
                      <PrivateRoute>
                        <Recap />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/history"
                    element={
                      <PrivateRoute>
                        <History />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/sessions"
                    element={
                      <PrivateRoute>
                        <LongestSessions />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/all"
                    element={
                      <PrivateRoute>
                        <AllStats />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/habits"
                    element={
                      <PrivateRoute>
                        <Habits />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/discoveries"
                    element={
                      <PrivateRoute>
                        <Discoveries />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/journey"
                    element={
                      <PrivateRoute>
                        <Journey />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/on-this-day"
                    element={
                      <PrivateRoute>
                        <OnThisDay />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/taste"
                    element={
                      <PrivateRoute>
                        <Taste />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <PrivateRoute>
                        <Profile />
                      </PrivateRoute>
                    }
                  />
                  <Route path="logout" element={<Logout />} />
                  <Route path="login" element={<Login />} />
                  <Route
                    path="/registrations-disabled"
                    element={<RegistrationsDisabled />}
                  />
                  <Route
                    path="/oauth/spotify" // Error page when someone accidentally configures their API_ENDPOINT to point to the frontend instead of the backend
                    element={<ApiEndpointSetToFronted />}
                  />
                  <Route
                    path="/top/songs"
                    element={
                      <PrivateRoute>
                        <Songs />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/top/albums"
                    element={
                      <PrivateRoute>
                        <Albums />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/top/artists"
                    element={
                      <PrivateRoute>
                        <Artists />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/collaborative/affinity"
                    element={
                      <PrivateRoute>
                        <Affinity />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/collaborative/top/songs/:mode"
                    element={
                      <PrivateRoute>
                        <CollaborativeSongs />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/collaborative/top/albums/:mode"
                    element={
                      <PrivateRoute>
                        <CollaborativeAlbums />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/collaborative/top/artists/:mode"
                    element={
                      <PrivateRoute>
                        <CollaborativeArtists />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/artist/:id"
                    element={
                      <PrivateRoute>
                        <ArtistStats />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/artist/:id/history"
                    element={
                      <PrivateRoute>
                        <ItemHistory item="artist" />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/album/:id"
                    element={
                      <PrivateRoute>
                        <AlbumStats />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/album/:id/history"
                    element={
                      <PrivateRoute>
                        <ItemHistory item="album" />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/song/:id"
                    element={
                      <PrivateRoute>
                        <TrackStats />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/song/:id/history"
                    element={
                      <PrivateRoute>
                        <ItemHistory item="song" />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/settings/*"
                    element={
                      <PrivateRoute>
                        <Settings />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/benchmarks"
                    element={
                      <PrivateRoute>
                        <Benchmarks />
                      </PrivateRoute>
                    }
                  />
                </Routes>
              </Layout>
            </Fragment>
          </BrowserRouter>
        </div>
      </ThemeProvider>
    </ShortcutsContextProvider>
  );
}

export default App;
