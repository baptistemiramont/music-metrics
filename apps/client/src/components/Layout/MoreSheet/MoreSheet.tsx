import { SwipeableDrawer } from "@mui/material";
import clsx from "clsx";
import { prefersReducedMotion } from "../../../services/gestures";
import Sider from "../Sider";
import s from "./index.module.css";

interface MoreSheetProps {
  open: boolean;
  onClose: () => void;
}

// Never called: no glide opens the sheet, More does
function onOpen() {}

// The rest of the menu on mobile, rising from the bottom when More is tapped,
// over the tab bar: a glide down, a tap outside or a link closes it. No glide
// up opens it, as the home indicator of an iPhone takes that one.
export default function MoreSheet({ open, onClose }: MoreSheetProps) {
  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      disableSwipeToOpen
      transitionDuration={prefersReducedMotion() ? 0 : undefined}
      slotProps={{ paper: { className: clsx(s.paper, "dark-vars") } }}>
      <div className={s.handle} />
      <Sider inSheet />
    </SwipeableDrawer>
  );
}
