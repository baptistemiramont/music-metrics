import { ReactNode } from "react";
import { Tooltip } from "@mui/material";
import clsx from "clsx";
import { Link } from "react-router-dom";
import Text from "../../../Text";
import { section } from "../../../../services/tabs";
import { SiderLink } from "../types";
import s from "./index.module.css";

interface SiderFooterProps {
  username: string;
  pathname: string;
  links: SiderLink[];
  search: ReactNode;
}

// The foot of the sider on desktop: the name of the account, then the search
// and the links of the account as icons, which their tooltips name
export default function SiderFooter({
  username,
  pathname,
  links,
  search,
}: SiderFooterProps) {
  return (
    <div className={s.root}>
      <div className={s.account}>
        <span className={s.avatar} aria-hidden="true">
          {Array.from(username)[0]?.toUpperCase()}
        </span>
        <Text
          element="div"
          onDark
          size="normal"
          className={s.name}
          title={username}>
          {username}
        </Text>
      </div>
      <div className={s.icons}>
        {search}
        {links.map((link) => {
          // Lit on every tab of the settings
          const active = section(pathname) === section(link.link);
          return (
            <Tooltip key={link.link} title={link.label} placement="top">
              <Link
                to={link.link}
                aria-label={link.label}
                aria-current={active ? "page" : undefined}
                className={clsx("icon-button", active && s.active)}>
                {active ? link.iconOn : link.icon}
              </Link>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
