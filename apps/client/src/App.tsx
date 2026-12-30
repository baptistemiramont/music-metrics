import { Fragment, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useMediaQuery } from "@mui/material";
import { ThemeProvider } from "@mui/system";
import { useSelector } from "react-redux";
import Layout from "./components/Layout";
import Message from "./components/Message";
import FailureBanner from "./components/FailureBanner";
import UpdateBanner from "./components/UpdateBanner";
import PageBoundary from "./components/PageBoundary";
import AffinityRoute from "./components/AffinityRoute";
import FrenchLanding from "./components/FrenchLanding";
import PrivateRoute from "./components/PrivateRoute";
import Wrapper from "./components/Wrapper";
import { paintThemeColor, useTheme } from "./services/theme";
import {
  selectDarkMode,
  selectLanguage,
  selectLoaded,
  selectUser,
} from "./services/redux/modules/user/selector";
import { selectAccounts } from "./services/redux/modules/admin/selector";
import PlaylistDialog from "./components/PlaylistDialog";
import { introPlays, useIntroEnd, useLongestIntro } from "./services/intro";
import { useDetectPointerType } from "./services/pointer";
import { ShortcutsContextProvider } from "./services/shortcuts";
import "./App.css";

// Each page is loaded as it opens (rsbuild.config.ts)
const Login = lazy(() => import("./scenes/Account/Login"));
const AllStats = lazy(() => import("./scenes/AllStats"));
const Discoveries = lazy(() => import("./scenes/Discoveries"));
const Journey = lazy(() => import("./scenes/Journey"));
const OnThisDay = lazy(() => import("./scenes/OnThisDay"));
const Profile = lazy(() => import("./scenes/Profile"));
const Habits = lazy(() => import("./scenes/Habits"));
const ArtistStats = lazy(() => import("./scenes/ArtistStats"));
const History = lazy(() => import("./scenes/History"));
const ItemHistory = lazy(() => import("./scenes/History/ItemHistory"));
const Home = lazy(() => import("./scenes/Home"));
const Logout = lazy(() => import("./scenes/Logout"));
const Recap = lazy(() => import("./scenes/Recap"));
const Settings = lazy(() => import("./scenes/Settings"));
const Spoken = lazy(() => import("./scenes/Spoken"));
const Taste = lazy(() => import("./scenes/Taste"));
const Albums = lazy(() => import("./scenes/Tops/Albums"));
const Artists = lazy(() => import("./scenes/Tops/Artists"));
const Songs = lazy(() => import("./scenes/Tops/Songs"));
const CollaborativeSongs = lazy(
  () => import("./scenes/Collaborative/Affinity/Songs"),
);
const CollaborativeAlbums = lazy(
  () => import("./scenes/Collaborative/Affinity/Albums"),
);
const CollaborativeArtists = lazy(
  () => import("./scenes/Collaborative/Affinity/Artists"),
);
const RegistrationsDisabled = lazy(
  () => import("./scenes/Error/RegistrationsDisabled"),
);
const Affinity = lazy(() => import("./scenes/Collaborative/Affinity"));
const TrackStats = lazy(() => import("./scenes/TrackStats"));
const LongestSessions = lazy(() => import("./scenes/LongestSessions"));
const AlbumStats = lazy(() => import("./scenes/AlbumStats"));
const Benchmarks = lazy(() => import("./scenes/Benchmarks"));
const ApiEndpointSetToFronted = lazy(
  () => import("./scenes/Error/ApiEndpointSetToFronted"),
);

// Beside the page, under the same PageBoundary: its effects wait for the script
// of the page
function IntroEnd() {
  const loaded = useSelector(selectLoaded);
  const user = useSelector(selectUser);
  const accounts = useSelector(selectAccounts);

  // The page shows once the account is known, and its accounts too when it
  // is logged in (PrivateRoute.tsx)
  useIntroEnd(loaded && (user === null || accounts.length > 0));
  return null;
}

function App() {
  const dark = useSelector(selectDarkMode);
  const language = useSelector(selectLanguage);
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

  useLongestIntro();

  return (
    <ShortcutsContextProvider>
      <ThemeProvider theme={theme}>
        <div className="app">
          {/* In a transition, the page left would stay without a sign until
              the script of the next one comes */}
          <BrowserRouter useTransitions={false}>
            <Wrapper />
            {/* Shown again from scratch in another language, every text
                read anew */}
            <Fragment key={language}>
              <Message />
              <UpdateBanner />
              <FailureBanner />
              <PlaylistDialog />
              <Layout>
                <PageBoundary>
                  <IntroEnd />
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
                      path="/podcasts"
                      element={
                        <PrivateRoute>
                          <Spoken kind="podcast" />
                        </PrivateRoute>
                      }
                    />
                    <Route
                      path="/audiobooks"
                      element={
                        <PrivateRoute>
                          <Spoken kind="audiobook" />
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
                    <Route path="/fr" element={<FrenchLanding />} />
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
                        <AffinityRoute>
                          <Affinity />
                        </AffinityRoute>
                      }
                    />
                    <Route
                      path="/collaborative/top/songs/:mode"
                      element={
                        <AffinityRoute>
                          <CollaborativeSongs />
                        </AffinityRoute>
                      }
                    />
                    <Route
                      path="/collaborative/top/albums/:mode"
                      element={
                        <AffinityRoute>
                          <CollaborativeAlbums />
                        </AffinityRoute>
                      }
                    />
                    <Route
                      path="/collaborative/top/artists/:mode"
                      element={
                        <AffinityRoute>
                          <CollaborativeArtists />
                        </AffinityRoute>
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
                </PageBoundary>
              </Layout>
            </Fragment>
          </BrowserRouter>
        </div>
      </ThemeProvider>
    </ShortcutsContextProvider>
  );
}

export default App;
