import { useContext } from "react";
import clsx from "clsx";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Album, Artist, Track } from "@music-metrics/contract";
import { selectUser } from "../../../services/redux/modules/user/selector";
import { LayoutContext } from "../LayoutContext";
import SiderSearch from "../../SiderSearch";
import { useNavigate } from "../../../services/hooks/useNavigate";
import { isInTabBar } from "../../../services/tabs";
import SiderCategory from "./SiderCategory/SiderCategory";
import SiderFooter from "./SiderFooter";
import SiderTitle from "./SiderTitle";
import s from "./index.module.css";
import { SiderCategory as SiderCategoryType } from "./types";
import {
  accountCategory,
  accountLinks,
  profileLink,
  useLinks,
} from "./useLinks";

interface SiderProps {
  className?: string;
  inSheet?: boolean;
}

export default function Sider({ className, inSheet }: SiderProps) {
  const layoutContext = useContext(LayoutContext);
  const user = useSelector(selectUser);
  const navigate = useNavigate();
  const location = useLocation();

  function goToArtist(artist: Artist) {
    navigate(`/artist/${artist.id}`);
    layoutContext.closeDrawer();
  }

  function goToTrack(track: Track) {
    navigate(`/song/${track.id}`);
    layoutContext.closeDrawer();
  }

  function goToAlbum(album: Album) {
    navigate(`/album/${album.id}`);
    layoutContext.closeDrawer();
  }

  // The sheet opens from the tab bar, which already holds some pages, and
  // ends with the account, which the sider on desktop keeps at its foot
  const categories = useLinks();
  const links = inSheet
    ? sheetCategories([...categories, accountCategory()])
    : categories;

  if (!user) {
    return null;
  }

  // A field in the sheet, a magnifier at the foot of the sider on desktop
  const search = (
    <SiderSearch
      iconOnly={!inSheet}
      showShortcut={!inSheet}
      onTrackClick={goToTrack}
      onAlbumClick={goToAlbum}
      onArtistClick={goToArtist}
    />
  );

  return (
    // The sider is dark in both themes, as the white points of the logo need
    <div className={clsx(s.root, "dark-vars", className, inSheet && s.sheet)}>
      {/* In the sheet, the brand is of no use and Home is a tab */}
      {inSheet ? (
        search
      ) : (
        <div className={s.title}>
          <SiderTitle />
        </div>
      )}
      <nav className={s.nav}>
        {links.map((category) => (
          <SiderCategory
            key={category.label}
            user={user}
            pathname={location.pathname}
            category={category}
            dense={!inSheet}
          />
        ))}
      </nav>
      {!inSheet && (
        <SiderFooter
          username={user.username}
          pathname={location.pathname}
          profile={profileLink()}
          links={accountLinks()}
          search={search}
        />
      )}
    </div>
  );
}

// The pages of the sheet, without those of the tab bar. The tab bar takes all
// the tops but one, too few for a category of their own: it ends the general
// pages.
function sheetCategories(categories: SiderCategoryType[]) {
  const left = categories.map((category) => ({
    ...category,
    items: category.items.filter((item) => !isInTabBar(item.link)),
  }));
  const [general, tops, ...others] = left;
  if (!general || !tops) {
    return left;
  }
  return [{ ...general, items: [...general.items, ...tops.items] }, ...others];
}
