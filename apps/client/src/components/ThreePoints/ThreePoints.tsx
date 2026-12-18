import { useState } from "react";
import { MoreHoriz, MoreVert } from "@mui/icons-material";
import {
  Button,
  ClickAwayListener,
  Fade,
  IconButton,
  Popper,
  Tooltip,
} from "@mui/material";
import clsx from "clsx";
import s from "./index.module.css";
import { texts } from "./texts";

export interface ThreePointItem {
  label: string;
  onClick: () => void;
  style?: "normal" | "destructive";
  disabled?: boolean;
  disabledTooltip?: string;
}

interface ThreePointsProps {
  items: ThreePointItem[];
  horizontal?: boolean;
}

export default function ThreePoints({ items, horizontal }: ThreePointsProps) {
  const [open, setOpen] = useState(false);
  // The button the menu opens from, once it is on the page
  const [button, setButton] = useState<HTMLButtonElement | null>(null);

  const internClick = (index: number) => {
    items[index]?.onClick();
    setOpen(false);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <div>
        <IconButton
          size="small"
          ref={setButton}
          onClick={() => setOpen((v) => !v)}>
          {horizontal ? (
            <MoreHoriz fontSize="small" />
          ) : (
            <MoreVert fontSize="small" />
          )}
        </IconButton>
        <Popper
          open={open}
          anchorEl={button}
          popperOptions={{ placement: "auto-start" }}
          // Above the bars, the header stuck at the top of the page included
          sx={{ zIndex: "modal" }}
          transition>
          {({ TransitionProps }) => (
            <Fade {...TransitionProps}>
              <div className={s.popper}>
                {items.map((item, index) => (
                  <Tooltip
                    key={item.label}
                    title={(item.disabled && item.disabledTooltip) || ""}>
                    <Button
                      key={index}
                      variant="text"
                      disabled={item.disabled}
                      // index.module.css has no .item, and no .normal for the
                      // items without a style: those keys turn into the class
                      // "undefined" the buttons have always carried.
                      className={clsx({
                        [String(s.item)]: true,
                        [String(s[item.style ?? "normal"])]: true,
                      })}
                      onClick={() => internClick(index)}>
                      {item.label}
                    </Button>
                  </Tooltip>
                ))}
                {items.length === 0 && (
                  <Button variant="text" disabled>
                    {texts().noAction}
                  </Button>
                )}
              </div>
            </Fade>
          )}
        </Popper>
      </div>
    </ClickAwayListener>
  );
}
