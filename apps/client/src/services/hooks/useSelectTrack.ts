import { useState } from "react";
import { VirtualElement } from "../../components/RightClickable/RightClickable";
import { compact } from "../tools";

interface UseSelectTracksProps {
  tracks: Array<{ id: string }>;
  // What the tracks are a list of: once it changes, the places selected hold
  // other tracks, and the selection starts over.
  list?: string;
}

export function useSelectTracks({ tracks, list }: UseSelectTracksProps) {
  const [selectedTracks, setSelectedTracks] = useState<number[]>([]);
  const [anchor, setAnchor] = useState<VirtualElement | undefined>();
  const [selectedIn, setSelectedIn] = useState(list);

  if (selectedIn !== list) {
    setSelectedIn(list);
    setSelectedTracks([]);
    setAnchor(undefined);
  }

  const uniqSongIds = compact(selectedTracks.map((index) => tracks[index]?.id));

  return { anchor, setAnchor, selectedTracks, setSelectedTracks, uniqSongIds };
}
