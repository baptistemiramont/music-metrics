import {
  AccountCircle,
  AccountCircleOutlined,
  Home,
  HomeOutlined,
  Celebration,
  CelebrationOutlined,
  History,
  HistoryOutlined,
  BarChart,
  BarChartOutlined,
  CalendarMonth,
  CalendarMonthOutlined,
  Explore,
  ExploreOutlined,
  Route,
  RouteOutlined,
  MusicNote,
  MusicNoteOutlined,
  Album,
  AlbumOutlined,
  Person,
  PersonOutlined,
  People,
  PeopleOutlined,
  Settings,
  SettingsOutlined,
  ExitToApp,
  Speed,
  SpeedOutlined,
  Interests,
  InterestsOutlined,
  Today,
  TodayOutlined,
  Podcasts,
  PodcastsOutlined,
  MenuBook,
  MenuBookOutlined,
} from "@mui/icons-material";
import { useSelector } from "react-redux";
import { compact } from "../../../services/tools";
import { selectAffinityEnabled } from "../../../services/redux/modules/settings/selector";
import { sharedTexts } from "../../../services/sharedTexts";
import { SiderCategory, SiderLink } from "./types";

export function useLinks() {
  const affinityEnabled = useSelector(selectAffinityEnabled);
  const pages = sharedTexts().pages;

  const result: Array<SiderCategory> = [
    {
      label: pages.general,
      items: compact([
        {
          label: pages.home,
          link: "/",
          icon: <HomeOutlined />,
          iconOn: <Home />,
        },
        {
          label: pages.recap,
          link: "/recap",
          icon: <CelebrationOutlined />,
          iconOn: <Celebration />,
        },
        {
          label: pages.history,
          link: "/history",
          icon: <HistoryOutlined />,
          iconOn: <History />,
        },
        {
          label: pages.longestSessions,
          link: "/sessions",
          icon: <SpeedOutlined />,
          iconOn: <Speed />,
        },
        {
          label: pages.allStats,
          link: "/all",
          icon: <BarChartOutlined />,
          iconOn: <BarChart />,
        },
        {
          label: pages.habits,
          link: "/habits",
          icon: <CalendarMonthOutlined />,
          iconOn: <CalendarMonth />,
        },
        {
          label: pages.discoveries,
          link: "/discoveries",
          icon: <ExploreOutlined />,
          iconOn: <Explore />,
        },
        {
          label: pages.journey,
          link: "/journey",
          icon: <RouteOutlined />,
          iconOn: <Route />,
        },
        {
          label: pages.onThisDay,
          link: "/on-this-day",
          icon: <TodayOutlined />,
          iconOn: <Today />,
        },
        {
          label: pages.taste,
          link: "/taste",
          icon: <InterestsOutlined />,
          iconOn: <Interests />,
        },
        {
          label: pages.podcasts,
          link: "/podcasts",
          icon: <PodcastsOutlined />,
          iconOn: <Podcasts />,
        },
        {
          label: pages.audiobooks,
          link: "/audiobooks",
          icon: <MenuBookOutlined />,
          iconOn: <MenuBook />,
        },
        // Last of the general pages, a category of its own costing the
        // sider more height than its one page
        affinityEnabled
          ? {
              label: pages.affinity,
              link: "/collaborative/affinity",
              icon: <PeopleOutlined />,
              iconOn: <People />,
              restrict: "guest",
            }
          : undefined,
      ]),
    },
    {
      label: pages.tops,
      items: [
        {
          label: pages.topSongs,
          link: "/top/songs",
          icon: <MusicNoteOutlined />,
          iconOn: <MusicNote />,
        },
        {
          label: pages.topArtists,
          link: "/top/artists",
          icon: <PersonOutlined />,
          iconOn: <Person />,
        },
        {
          label: pages.topAlbums,
          link: "/top/albums",
          icon: <AlbumOutlined />,
          iconOn: <Album />,
        },
      ],
    },
  ];
  return result;
}

// The page of the account, which its name opens at the foot of the sider on
// desktop
export function profileLink(): SiderLink {
  return {
    label: sharedTexts().pages.profile,
    link: "/profile",
    icon: <AccountCircleOutlined />,
    iconOn: <AccountCircle />,
  };
}

// The settings and the logout, as icons at the foot of the sider on desktop
export function accountLinks(): SiderLink[] {
  const pages = sharedTexts().pages;

  return [
    {
      label: pages.settings,
      link: "/settings/account",
      icon: <SettingsOutlined />,
      iconOn: <Settings />,
    },
    {
      label: pages.logout,
      link: "/logout",
      icon: <ExitToApp />,
      iconOn: <ExitToApp />,
    },
  ];
}

// The account under the pages in the sheet: its profile, its settings and
// the logout
export function accountCategory(): SiderCategory {
  return {
    label: sharedTexts().pages.account,
    items: [profileLink(), ...accountLinks()],
  };
}
