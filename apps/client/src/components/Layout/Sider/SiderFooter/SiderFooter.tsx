import { ReactNode } from "react";
import { Tooltip } from "@mui/material";
import clsx from "clsx";
import { Link } from "react-router-dom";
import Avatar from "../../../Avatar";
import Text from "../../../Text";
import { section } from "../../../../services/tabs";
import { SiderLink } from "../types";
import s from "./index.module.css";

interface SiderFooterProps {
  username: string;
  pathname: string;
  profile: SiderLink;
  links: SiderLink[];
  search: ReactNode;
}

// The foot of the sider on desktop: the name of the account, which opens its
// profile, then the search and the links of the account as icons, which their
// tooltips name
export default function SiderFooter({
  username,
  pathname,
  profile,
  links,
  search,
}: SiderFooterProps) {
  // Lit on every tab of the settings, as the profile on its page
  const isOpen = (link: SiderLink) => section(pathname) === section(link.link);
  const onProfile = isOpen(profile);

  return (
    <div className={s.root}>
      {/* The name stays the name of the link, its tooltip tells where it
          leads */}
      <Tooltip title={profile.label} placement="top" describeChild>
        <Link
          to={profile.link}
          aria-current={onProfile ? "page" : undefined}
          className={clsx(s.account, onProfile && s.active)}>
          <Avatar name={username} size={24} />
          <Text element="span" onDark size="normal" className={s.name}>
            {username}
          </Text>
        </Link>
      </Tooltip>
      <div className={s.icons}>
        {search}
        {links.map((link) => {
          const active = isOpen(link);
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
