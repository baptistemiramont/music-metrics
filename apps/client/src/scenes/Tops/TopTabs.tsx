import ButtonsHeader from "../../components/ButtonsHeader";
import { useSider } from "../../components/Layout/useSider";
import { texts } from "./texts";

interface TopTabsProps {
  /** The genre the top is narrowed to, empty for all of them */
  genre: string;
}

// The tabs of the 3 tops, each opening narrowed to the genre of the one shown,
// on the period the browser tab keeps. On mobile, the tab bar stands for them.
export default function TopTabs({ genre }: TopTabsProps) {
  const t = texts().tabs;
  const { siderIsDrawer } = useSider();

  if (siderIsDrawer) {
    return null;
  }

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
