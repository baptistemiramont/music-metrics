import ButtonsHeader from "../../components/ButtonsHeader";
import { texts } from "./texts";

interface TopTabsProps {
  /** The genre the top is narrowed to, empty for all of them */
  genre: string;
}

// The tabs of the 3 tops, each opening narrowed to the genre of the one shown,
// on the period the browser tab keeps
export default function TopTabs({ genre }: TopTabsProps) {
  const t = texts().tabs;

  return (
    <ButtonsHeader
      items={[
        { url: "/top/songs", label: t.songs },
        { url: "/top/artists", label: t.artists },
        { url: "/top/albums", label: t.albums },
      ]}
      query={genre ? `?${new URLSearchParams({ genre })}` : ""}
    />
  );
}
