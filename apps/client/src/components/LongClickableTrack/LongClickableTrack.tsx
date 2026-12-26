import { cloneElement, ReactElement } from "react";
import { ShownTrack } from "@music-metrics/contract";
import { useBooleanState, useLongPress } from "../../services/hooks/hooks";
import Dialog from "../Dialog";
import TrackOptionsContent from "../TrackOptionsContent";

interface LongClickableTrackProps {
  children: ReactElement;
  track: ShownTrack;
  onRemove?: () => void;
}

export default function LongClickableTrack({
  children,
  track,
  onRemove,
}: LongClickableTrackProps) {
  const [isOpen, open, close] = useBooleanState();
  const divProps = useLongPress(open);

  // Nothing can be asked of Spotify about a local file, only to remove it.
  if (track.is_local && !onRemove) {
    return children;
  }

  return (
    <>
      {cloneElement(children, divProps)}
      <Dialog title={track.name} onClose={close} open={isOpen} fullWidth>
        <TrackOptionsContent
          track={track}
          onClose={close}
          onRemove={onRemove}
        />
      </Dialog>
    </>
  );
}
