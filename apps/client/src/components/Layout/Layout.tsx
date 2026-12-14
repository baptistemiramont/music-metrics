import React, { useState } from "react";
import { Drawer } from "@mui/material";
import clsx from "clsx";
import { useSelector } from "react-redux";
import { DateFormatter } from "../../services/date";
import { useKeptAt } from "../../services/offline";
import { selectPublicToken } from "../../services/redux/modules/user/selector";
import Text from "../Text";
import s from "./index.module.css";
import Sider from "./Sider";
import { LayoutContext } from "./LayoutContext";
import { useSider } from "./useSider";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [open, setOpen] = useState(false);
  const { siderAllowed, siderIsDrawer } = useSider();

  const publicToken = useSelector(selectPublicToken);
  const keptAt = useKeptAt();

  const layoutContextValue = {
    openDrawer: () => setOpen(true),
    closeDrawer: () => setOpen(false),
  };

  return (
    <LayoutContext.Provider value={layoutContextValue}>
      <div className={s.root}>
        {siderAllowed && siderIsDrawer && (
          <Drawer open={open} anchor="left" onClose={() => setOpen(false)}>
            <Sider isDrawer />
          </Drawer>
        )}
        <section className={s.sider}>
          {siderAllowed && !siderIsDrawer && <Sider />}
        </section>
        <section
          className={clsx({
            [s.content]: true,
            [s.contentdrawer]: siderAllowed && !siderIsDrawer,
          })}>
          {keptAt !== null && (
            <div className={s.offline}>
              <Text size="normal">
                Offline, showing stats from{" "}
                {DateFormatter.listenedAt(new Date(keptAt))}
              </Text>
            </div>
          )}
          {publicToken && (
            <div className={s.publictoken}>
              <Text size="normal">You are viewing as guest</Text>
            </div>
          )}
          {children}
        </section>
      </div>
    </LayoutContext.Provider>
  );
}
