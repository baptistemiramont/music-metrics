// The pages the tab bar holds on mobile, the rest of the menu being in the
// drawer that More opens. Their labels and icons are in TabBar.tsx, to keep
// this file free of JSX for the tests.
export const tabs = [
  { key: "home", link: "/" },
  { key: "songs", link: "/top/songs" },
  { key: "artists", link: "/top/artists" },
  { key: "albums", link: "/top/albums" },
] as const;

export type TabKey = (typeof tabs)[number]["key"] | "more";

export function isInTabBar(link: string) {
  return tabs.some((tab) => tab.link === link);
}

// The page of an artist, an album or a song belongs to no tab, as the tops,
// the history and the search all lead to it.
const prefixesOfNoTab = ["/artist/", "/album/", "/song/"];

export function activeTab(pathname: string): TabKey | null {
  const path =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  const tab = tabs.find((t) => t.link === path);
  if (tab) {
    return tab.key;
  }
  if (prefixesOfNoTab.some((prefix) => path.startsWith(prefix))) {
    return null;
  }
  return "more";
}
