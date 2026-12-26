import { PlayArrow } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import clsx from "clsx";
import { SpotifyImage } from "@music-metrics/contract";
import { playTrack } from "../../services/redux/modules/user/thunk";
import { useAppDispatch } from "../../services/redux/tools";
import IdealImage from "../IdealImage";
import s from "./index.module.css";

interface PlayButtonProps {
  id: string;
  covers: SpotifyImage[];
  // Spotify cannot be asked to play a local file.
  isLocal?: boolean;
  className?: string;
}

export default function PlayButton({
  id,
  covers,
  isLocal,
  className,
}: PlayButtonProps) {
  const dispatch = useAppDispatch();

  const play = () => {
    dispatch(playTrack(id));
  };

  return (
    <div className={clsx(s.root, className)}>
      <IdealImage
        images={covers}
        size={48}
        className={clsx("play-image", s.image)}
      />
      {!isLocal && (
        <IconButton onClick={play} className="play-button">
          <PlayArrow className={s.icon} />
        </IconButton>
      )}
    </div>
  );
}
