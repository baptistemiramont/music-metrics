import { CSSProperties, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowBackIosNew } from "@mui/icons-material";
import { backProgress, fromLeftEdge, isBack } from "../../../services/gestures";
import GestureSign from "./GestureSign";
import { historyIndex } from "./history";
import { useGlide } from "./useGlide";
import s from "./index.module.css";

interface Sign {
  progress: number;
  height: number;
}

// Going back from the left edge, in the installed app, where the browser
// has no back gesture of its own: a glide from the edge to the right, past
// its threshold, opens the page before, a sign following the finger. The
// router's navigate, as the app's one only takes a path.
export default function BackSwipe() {
  const navigate = useNavigate();
  const [sign, setSign] = useState<Sign | null>(null);

  useGlide({
    active: true,
    begin: (start) => fromLeftEdge(start) && (historyIndex() ?? 0) > 0,
    follow: (glide) =>
      setSign({ progress: backProgress(glide), height: glide.start.y }),
    end: (glide) => {
      setSign(null);
      if (isBack(glide)) {
        navigate(-1);
      }
    },
    cancel: () => setSign(null),
  });

  if (!sign || sign.progress === 0) {
    return null;
  }

  return (
    <GestureSign
      className={s.back}
      progress={sign.progress}
      style={{ "--height": `${sign.height}px` } as CSSProperties}>
      <ArrowBackIosNew fontSize="small" />
    </GestureSign>
  );
}
