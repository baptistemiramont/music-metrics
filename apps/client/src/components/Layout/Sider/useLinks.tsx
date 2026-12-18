import {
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
} from "@mui/icons-material";
import { useSelector } from "react-redux";
import { selectAffinityEnabled } from "../../../services/redux/modules/settings/selector";
import { compact } from "../../../services/tools";
import { SiderCategory } from "./types";

export function useLinks() {
  const affinityEnabled = useSelector(selectAffinityEnabled);

  const result: Array<SiderCategory> = compact([
    {
      label: "General",
      items: [
        { label: "Home", link: "/", icon: <HomeOutlined />, iconOn: <Home /> },
        {
          label: "Recap",
          link: "/recap",
          icon: <CelebrationOutlined />,
          iconOn: <Celebration />,
        },
        {
          label: "History",
          link: "/history",
          icon: <HistoryOutlined />,
          iconOn: <History />,
        },
        {
          label: "Longest sessions",
          link: "/sessions",
          icon: <SpeedOutlined />,
          iconOn: <Speed />,
        },
        {
          label: "All stats",
          link: "/all",
          icon: <BarChartOutlined />,
          iconOn: <BarChart />,
        },
        {
          label: "Habits",
          link: "/habits",
          icon: <CalendarMonthOutlined />,
          iconOn: <CalendarMonth />,
        },
        {
          label: "Discoveries",
          link: "/discoveries",
          icon: <ExploreOutlined />,
          iconOn: <Explore />,
        },
        {
          label: "Music journey",
          link: "/journey",
          icon: <RouteOutlined />,
          iconOn: <Route />,
        },
        {
          label: "Taste",
          link: "/taste",
          icon: <InterestsOutlined />,
          iconOn: <Interests />,
        },
      ],
    },
    {
      label: "Tops",
      items: [
        {
          label: "Top songs",
          link: "/top/songs",
          icon: <MusicNoteOutlined />,
          iconOn: <MusicNote />,
        },
        {
          label: "Top artists",
          link: "/top/artists",
          icon: <PersonOutlined />,
          iconOn: <Person />,
        },
        {
          label: "Top albums",
          link: "/top/albums",
          icon: <AlbumOutlined />,
          iconOn: <Album />,
        },
      ],
    },
    affinityEnabled
      ? {
          label: "With people",
          items: [
            {
              label: "Affinity",
              link: "/collaborative/affinity",
              icon: <PeopleOutlined />,
              iconOn: <People />,
              restrict: "guest",
            },
          ],
        }
      : undefined,
    {
      label: "Settings",
      items: [
        {
          label: "Settings",
          link: "/settings/account",
          icon: <SettingsOutlined />,
          iconOn: <Settings />,
        },
        {
          label: "Logout",
          link: "/logout",
          icon: <ExitToApp />,
          iconOn: <ExitToApp />,
        },
      ],
    },
  ]);
  return result;
}
