import React, { useRef, useState } from "react";
import clsx from "clsx";
import { useSelector } from "react-redux";
import { DateFormatter } from "../../services/date";
import { isInstalled } from "../../services/gestures";
import { useKeptAt } from "../../services/offline";
import {
  selectPublicToken,
  selectUser,
} from "../../services/redux/modules/user/selector";
import Text from "../Text";
import s from "./index.module.css";
import MoreSheet from "./MoreSheet";
import Sider from "./Sider";
import TabBar from "./TabBar";
import { texts } from "./texts";
import BackSwipe from "./Gestures/BackSwipe";
import PullToRefresh from "./Gestures/PullToRefresh";
import { usePageArrival } from "./Gestures/usePageArrival";
import { useTabSwipe } from "./Gestures/useTabSwipe";
import { LayoutContext } from "./LayoutContext";
import { useScrollToTopOnArrival } from "./useScrollToTopOnArrival";
import { useSider } from "./useSider";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [open, setOpen] = useState(false);
  const { siderAllowed, siderIsDrawer } = useSider();

  const publicToken = useSelector(selectPublicToken);
  const user = useSelector(selectUser);
  const tabBarShown = siderAllowed && siderIsDrawer && user !== null;
  const keptAt = useKeptAt();
  const t = texts();

  // The browser keeps its own back and refresh gestures, the installed app
  // lacks them
  const [installed] = useState(() => isInstalled(navigator, window));
  const content = useRef<HTMLElement>(null);
  useScrollToTopOnArrival();
  useTabSwipe(tabBarShown);
  usePageArrival(content, siderAllowed && siderIsDrawer);

  const layoutContextValue = {
    openDrawer: () => setOpen(true),
    closeDrawer: () => setOpen(false),
  };

  return (
    <LayoutContext.Provider value={layoutContextValue}>
      <div className={s.root}>
        {siderAllowed && siderIsDrawer && (
          <MoreSheet open={open} onClose={layoutContextValue.closeDrawer} />
        )}
        <section className={s.sider}>
          {siderAllowed && !siderIsDrawer && <Sider />}
        </section>
        <section
          ref={content}
          className={clsx(
            s.content,
            siderAllowed && !siderIsDrawer && s.contentdrawer,
            tabBarShown && s.contenttabbar,
          )}>
          {keptAt !== null && (
            <div className={s.offline}>
              <Text size="normal">
                {t.offline(DateFormatter.listenedAt(new Date(keptAt)))}
              </Text>
            </div>
          )}
          {publicToken && (
            <div className={s.publictoken}>
              <Text size="normal">{t.guest}</Text>
            </div>
          )}
          {children}
        </section>
        {tabBarShown && <TabBar />}
        {tabBarShown && installed && <BackSwipe />}
        {tabBarShown && installed && <PullToRefresh />}
      </div>
    </LayoutContext.Provider>
  );
}
