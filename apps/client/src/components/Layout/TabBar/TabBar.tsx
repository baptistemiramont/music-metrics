import { MouseEvent, ReactNode, useContext } from "react";
import clsx from "clsx";
import { Link, useLocation } from "react-router-dom";
import {
  AccountCircle,
  AccountCircleOutlined,
  Home,
  HomeOutlined,
  MoreHoriz,
  MusicNote,
  MusicNoteOutlined,
  Person,
  PersonOutlined,
} from "@mui/icons-material";
import { prefersReducedMotion } from "../../../services/gestures";
import { sharedTexts } from "../../../services/sharedTexts";
import { activeTab, TabKey, tabLink, tabs } from "../../../services/tabs";
import { LayoutContext } from "../LayoutContext";
import { texts } from "../texts";
import s from "./index.module.css";

const icons: Record<TabKey, { icon: ReactNode; iconOn: ReactNode }> = {
  home: { icon: <HomeOutlined />, iconOn: <Home /> },
  songs: { icon: <MusicNoteOutlined />, iconOn: <MusicNote /> },
  artists: { icon: <PersonOutlined />, iconOn: <Person /> },
  profile: { icon: <AccountCircleOutlined />, iconOn: <AccountCircle /> },
  more: { icon: <MoreHoriz />, iconOn: <MoreHoriz /> },
};

function TabContent({ tab, active }: { tab: TabKey; active: boolean }) {
  const icon = icons[tab];
  const labels: Record<TabKey, string> = {
    home: sharedTexts().pages.home,
    profile: sharedTexts().pages.profile,
    ...texts().tabs,
  };
  return (
    <>
      {active ? icon.iconOn : icon.icon}
      <span className={s.label}>{labels[tab]}</span>
    </>
  );
}

// A tap on the tab of the page shown brings the page back to its top, as in
// an app. A tap that opens a browser tab stays a link.
function scrollToTopOnTap(event: MouseEvent<HTMLAnchorElement>) {
  const { button, metaKey, ctrlKey, shiftKey, altKey } = event;
  if (button !== 0 || metaKey || ctrlKey || shiftKey || altKey) {
    return;
  }
  event.preventDefault();
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  });
}

// The main pages under the thumb on mobile, More opening the sheet of the
// rest of the menu. Dark in both themes, like the sider it stands for.
export default function TabBar() {
  const { pathname, search } = useLocation();
  const layoutContext = useContext(LayoutContext);
  const active = activeTab(pathname);

  return (
    <nav className={clsx(s.root, "dark-vars")}>
      {tabs.map(({ key, link }) => (
        <Link
          key={key}
          to={tabLink(link, pathname, search)}
          className={clsx(s.tab, active === key && s.active)}
          aria-current={active === key ? "page" : undefined}
          onClick={active === key ? scrollToTopOnTap : undefined}>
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
