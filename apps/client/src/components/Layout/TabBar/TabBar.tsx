import { ReactNode, useContext } from "react";
import clsx from "clsx";
import { Link, useLocation } from "react-router-dom";
import {
  Album,
  AlbumOutlined,
  Home,
  HomeOutlined,
  MoreHoriz,
  MusicNote,
  MusicNoteOutlined,
  Person,
  PersonOutlined,
} from "@mui/icons-material";
import { activeTab, TabKey, tabs } from "../../../services/tabs";
import { LayoutContext } from "../LayoutContext";
import s from "./index.module.css";

const displays: Record<
  TabKey,
  { label: string; icon: ReactNode; iconOn: ReactNode }
> = {
  home: { label: "Home", icon: <HomeOutlined />, iconOn: <Home /> },
  songs: { label: "Songs", icon: <MusicNoteOutlined />, iconOn: <MusicNote /> },
  artists: { label: "Artists", icon: <PersonOutlined />, iconOn: <Person /> },
  albums: { label: "Albums", icon: <AlbumOutlined />, iconOn: <Album /> },
  more: { label: "More", icon: <MoreHoriz />, iconOn: <MoreHoriz /> },
};

function TabContent({ tab, active }: { tab: TabKey; active: boolean }) {
  const display = displays[tab];
  return (
    <>
      {active ? display.iconOn : display.icon}
      <span className={s.label}>{display.label}</span>
    </>
  );
}

// The main pages under the thumb on mobile, More opening the drawer for the
// rest of the menu. Dark in both themes, like the sider it stands for.
export default function TabBar() {
  const { pathname } = useLocation();
  const layoutContext = useContext(LayoutContext);
  const active = activeTab(pathname);

  return (
    <nav className={clsx(s.root, "dark-vars")}>
      {tabs.map(({ key, link }) => (
        <Link
          key={key}
          to={link}
          className={clsx(s.tab, active === key && s.active)}
          aria-current={active === key ? "page" : undefined}>
          <TabContent tab={key} active={active === key} />
        </Link>
      ))}
      <button
        type="button"
        onClick={layoutContext.openDrawer}
        className={clsx(s.tab, active === "more" && s.active)}>
        <TabContent tab="more" active={active === "more"} />
      </button>
    </nav>
  );
}
