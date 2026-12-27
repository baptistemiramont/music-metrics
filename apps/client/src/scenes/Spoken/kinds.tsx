import { MenuBookOutlined, PodcastsOutlined } from "@mui/icons-material";
import { SpokenKind } from "@music-metrics/contract";

// Where Spotify has no cover
export const icons = {
  podcast: <PodcastsOutlined />,
  audiobook: <MenuBookOutlined />,
} satisfies Record<SpokenKind, React.ReactNode>;

// The page of each kind, by its name and its path
export const pageOf = {
  podcast: "podcasts",
  audiobook: "audiobooks",
} as const satisfies Record<SpokenKind, string>;
