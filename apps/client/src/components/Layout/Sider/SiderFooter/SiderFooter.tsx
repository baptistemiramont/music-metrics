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
}

// The account at the foot of the sider on desktop: its name, then its links
// as icons, which their tooltips name
export default function SiderFooter({
  username,
  pathname,
  links,
}: SiderFooterProps) {
  return (
    <div className={s.root}>
      <Text
        element="div"
        onDark
        greyed
        size="normal"
        className={s.name}
        title={username}>
        {username}
      </Text>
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
  );
}
