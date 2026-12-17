import { useContext } from "react";
import clsx from "clsx";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useShareLink } from "../../../services/hooks/hooks";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { selectUser } from "../../../services/redux/modules/user/selector";
import { useAppDispatch } from "../../../services/redux/tools";
import { LayoutContext } from "../LayoutContext";
import SiderSearch from "../../SiderSearch";
import { Album, Artist, Track } from "../../../services/types";
import { useNavigate } from "../../../services/hooks/useNavigate";
import { isInTabBar } from "../../../services/tabs";
import SiderCategory from "./SiderCategory/SiderCategory";
import SiderTitle from "./SiderTitle";
import s from "./index.module.css";
import { useLinks } from "./useLinks";

interface SiderProps {
  className?: string;
  inSheet?: boolean;
}

export default function Sider({ className, inSheet }: SiderProps) {
  const dispatch = useAppDispatch();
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

  function copyCurrentPage() {
    if (!user?.publicToken) {
      dispatch(
        alertMessage({
          level: "error",
          message:
            "No public token generated, go to the settings page to generate one",
        }),
      );
      return;
    }
    dispatch(
      alertMessage({
        level: "info",
        message: "Copied current page to clipboard with public token",
      }),
    );
  }

  const toCopy = useShareLink();

  // The sheet opens from the tab bar, which already holds some pages
  const links = useLinks().map((category) =>
    inSheet
      ? {
          ...category,
          items: category.items.filter((item) => !isInTabBar(item.link)),
        }
      : category,
  );

  if (!user) {
    return null;
  }

  return (
    // The sider is dark in both themes, as the white points of the logo need
    <div className={clsx(s.root, "dark-vars", className, inSheet && s.sheet)}>
      {/* In the sheet, the brand is of no use and Home is a tab */}
      {!inSheet && (
        <div className={s.title}>
          <SiderTitle />
        </div>
      )}
      <SiderSearch
        showShortcut={!inSheet}
        onTrackClick={goToTrack}
        onAlbumClick={goToAlbum}
        onArtistClick={goToArtist}
      />
      <nav>
        {links.map((category) => (
          <SiderCategory
            key={category.label}
            user={user}
            pathname={location.pathname}
            onCopy={copyCurrentPage}
            toCopy={toCopy ?? ""}
            category={category}
          />
        ))}
      </nav>
    </div>
  );
}
