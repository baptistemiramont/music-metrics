import type { Direction } from "./gestures";

// The pages the tab bar holds on mobile, the rest of the menu being in the
// sheet that More opens. Their labels and icons are in TabBar.tsx, to keep
// this file free of JSX for the tests.
export const tabs = [
  { key: "home", link: "/" },
  { key: "songs", link: "/top/songs" },
  { key: "artists", link: "/top/artists" },
  { key: "profile", link: "/profile" },
] as const;

export type TabKey = (typeof tabs)[number]["key"] | "more";

export function isInTabBar(link: string) {
  return tabs.some((tab) => tab.link === link);
}

// The page of an artist, an album or a song belongs to no tab, as the tops,
// the history and the search all lead to it.
const prefixesOfNoTab = ["/artist/", "/album/", "/song/"];

export function activeTab(pathname: string): TabKey | null {
  const path = withoutTrailingSlash(pathname);
  const tab = tabs.find((t) => t.link === path);
  if (tab) {
    return tab.key;
  }
  if (prefixesOfNoTab.some((prefix) => path.startsWith(prefix))) {
    return null;
  }
  return "more";
}

function tabIndex(pathname: string) {
  const active = activeTab(pathname);
  return tabs.findIndex((tab) => tab.key === active);
}

function isTop(pathname: string) {
  return withoutTrailingSlash(pathname).startsWith("/top/");
}

// The link of a tab from the page shown: from a top to another, it keeps the
// genre the top is narrowed to, as the tabs of the tops do on desktop.
export function tabLink(link: string, pathname: string, search: string) {
  const genre = new URLSearchParams(search).get("genre");
  if (!genre || !isTop(pathname) || !isTop(link)) {
    return link;
  }
  return `${link}?${new URLSearchParams({ genre })}`;
}

// The tab a swipe leads to from a page, in the order of the tab bar: none
// past its ends, More being no page, nor from a page out of the tab bar.
export function neighbourTab(
  pathname: string,
  direction: Direction,
  search: string,
): string | null {
  const index = tabIndex(pathname);
  if (index === -1 || direction === 0) {
    return null;
  }
  const link = tabs[index + direction]?.link;
  return link ? tabLink(link, pathname, search) : null;
}

// A page, at its place in the history of the browser tab, as the router
// numbers it. The side it arrives from needs the order of the tabs, so it is
// told here: a module the tests load can only import types from another.
export interface Visit {
  pathname: string;
  historyIndex: number | undefined;
}

function withoutTrailingSlash(pathname: string) {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}

// The section of a page, settings for each tab of the settings
export function section(pathname: string) {
  return pathname.split("/")[1];
}

// Two parts of a same section, as those of the settings, which have their own
// row of tabs. The pages of an artist, an album or a song are each their own,
// and so are the tops, whose row of tabs the tab bar stands for on mobile.
function sameSection(previous: string, next: string) {
  return (
    section(previous) === section(next) &&
    section(next) !== "top" &&
    !prefixesOfNoTab.some((prefix) => next.startsWith(prefix))
  );
}

// The side a page arrives from: 1 from the right, -1 from the left, 0 in
// place, null when nothing arrives. Between two tabs, the order of the tab
// bar gives it, as a swipe does. Elsewhere, going forward in the history
// comes from the right and going back from the left.
export function arrivalDirection(
  previous: Visit,
  next: Visit,
): Direction | null {
  const from = withoutTrailingSlash(previous.pathname);
  const to = withoutTrailingSlash(next.pathname);
  if (from === to) {
    return null;
  }
  const fromTab = tabIndex(from);
  const toTab = tabIndex(to);
  if (fromTab !== -1 && toTab !== -1) {
    return Math.sign(toTab - fromTab) as Direction;
  }
  if (sameSection(from, to)) {
    return null;
  }
  if (previous.historyIndex === undefined || next.historyIndex === undefined) {
    return 0;
  }
  return Math.sign(next.historyIndex - previous.historyIndex) as Direction;
}

// Whether a page arrives at its top rather than at the scroll of the page
// before it. Gone back or forward to, it is the browser that gives a page back
// the scroll it had.
export function arrivesAtTop(
  from: string,
  to: string,
  backOrForward: boolean,
): boolean {
  return (
    !backOrForward && withoutTrailingSlash(from) !== withoutTrailingSlash(to)
  );
}
