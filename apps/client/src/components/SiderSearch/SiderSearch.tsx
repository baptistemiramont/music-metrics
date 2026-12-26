import { Search } from "@mui/icons-material";
import { Popover, Tooltip } from "@mui/material";
import clsx from "clsx";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Album, Artist, Track } from "@music-metrics/contract";
import { api } from "../../services/apis/api";
import { useConditionalAPI } from "../../services/hooks/hooks";
import {
  stringifySequence,
  useRegisterShortcut,
} from "../../services/shortcuts";
import s from "./index.module.css";
import { SearchPaper } from "./searchPaper/searchPaper";
import { Shortcut } from "../shortcut/shortcut";
import { compact } from "../../services/tools";
import { sharedTexts } from "../../services/sharedTexts";

interface SiderSearchProps {
  onTrackClick?: (track: Track) => void;
  onArtistClick?: (artist: Artist) => void;
  onAlbumClick?: (album: Album) => void;
  inputClassname?: string;
  showShortcut: boolean;
  // A magnifier, which its tooltip names, rather than a field
  iconOnly?: boolean;
}

export default function SiderSearch({
  onTrackClick,
  onArtistClick,
  onAlbumClick,
  inputClassname,
  showShortcut,
  iconOnly,
}: SiderSearchProps) {
  const [search, setSearch] = useState("");
  const [results, loading] = useConditionalAPI(
    search.length >= 3,
    api.search,
    search,
  );
  const [open, setOpen] = useState(false);

  if (showShortcut) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useRegisterShortcut("Meta+k", () => setOpen(true));
  }

  function handleTrackClick(track: Track) {
    setSearch("");
    setOpen(false);
    onTrackClick?.(track);
  }

  function handleAlbumClick(album: Album) {
    setSearch("");
    setOpen(false);
    onAlbumClick?.(album);
  }

  function handleArtistClick(artist: Artist) {
    setSearch("");
    setOpen(false);
    onArtistClick?.(artist);
  }

  const filteredResults = {
    tracks: onTrackClick && results?.tracks,
    albums: onAlbumClick && results?.albums,
    artists: onArtistClick && results?.artists,
  };

  const wrapperRef = useRef(null);

  return (
    <>
      {iconOnly ? (
        <Tooltip
          placement="top"
          title={
            showShortcut
              ? `${sharedTexts().search} (${stringifySequence("Meta+k")})`
              : sharedTexts().search
          }>
          <button
            type="button"
            aria-label={sharedTexts().search}
            className="no-button icon-button"
            onClick={() => setOpen(true)}>
            <Search />
          </button>
        </Tooltip>
      ) : (
        <div
          className={clsx(s.input, inputClassname)}
          role="button"
          onClick={() => setOpen(true)}>
          <Search fontSize="small" />
          <span className={s.label}>{sharedTexts().search}</span>
          {showShortcut && <Shortcut sequence="Meta+k" />}
        </div>
      )}

      {/* Out of the menu, so that a sheet left moved by a glide does not move
          it: the search stands 200 pixels from the top of the screen */}
      {createPortal(
        <div
          ref={wrapperRef}
          style={{
            top: 200,
            left: 0,
            right: 0,
            bottom: 0,
            position: "fixed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}>
          <Popover
            open={open}
            onClose={() => setOpen(false)}
            anchorEl={() => wrapperRef.current}
            transformOrigin={{ horizontal: "center", vertical: "top" }}
            anchorOrigin={{ horizontal: "center", vertical: "top" }}
            slotProps={{
              // The page dims behind the search, as behind the dialogs
              backdrop: { invisible: false },
              paper: {
                style: { overflow: "hidden", width: "min(600px, 95vw)" },
              },
            }}>
            <SearchPaper
              tracks={filteredResults.tracks}
              albums={filteredResults.albums}
              artists={filteredResults.artists}
              loading={loading}
              text={search}
              onChangeText={setSearch}
              onTrackClick={handleTrackClick}
              onAlbumClick={handleAlbumClick}
              onArtistClick={handleArtistClick}
              displays={compact([
                onArtistClick ? "artist" : undefined,
                onTrackClick ? "track" : undefined,
                onAlbumClick ? "album" : undefined,
              ])}
            />
          </Popover>
        </div>,
        document.body,
      )}
    </>
  );
}
