import { useContext } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import Text from "../../../Text";
import { SiderCategory as SiderCategoryType } from "../types";
import { LayoutContext } from "../../LayoutContext";
import { User } from "../../../../services/redux/modules/user/types";
import s from "./index.module.css";

interface SiderCategoryProps {
  category: SiderCategoryType;
  pathname: string;
  user: User;
  dense?: boolean;
}

export default function SiderCategory({
  category,
  pathname,
  user,
  dense,
}: SiderCategoryProps) {
  const layoutContext = useContext(LayoutContext);

  const links = category.items.filter(
    (item) => !item.restrict || (item.restrict === "guest" && !user.isGuest),
  );

  if (links.length === 0) {
    return null;
  }

  return (
    <div className={clsx(s.category, dense && s.dense)} key={category.label}>
      <Text element="div" onDark className={s.categoryname} size="small">
        {category.label}
      </Text>
      {links.map((link) => {
        const active = pathname === link.link;
        return (
          <Link
            to={link.link}
            className={s.link}
            key={link.label}
            onClick={layoutContext.closeDrawer}>
            <Text
              size="normal"
              onDark
              element="div"
              className={clsx(s.linkcontent, active && s.active)}>
              {active ? link.iconOn : link.icon}
              {link.label}
            </Text>
          </Link>
        );
      })}
    </div>
  );
}
