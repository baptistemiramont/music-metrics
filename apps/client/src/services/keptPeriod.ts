// The prefix of the period in the words of an address: the one a tab keeps,
// and the one of the links shared from a page before the share button left
// the sider, which still open on their period.
export const GLOBAL_PREFIX = "g";

// The tab keeps its period in those words, so that a reload, pulled on a phone
// or not, opens on it rather than on the default one. A new tab starts on the
// default, unless it copies another.
export const KEPT_PERIOD_KEY = "period";

// The address a page reads its period from: its link when the link names a
// period, else the period its tab kept.
export function openingPeriod(link: URLSearchParams, kept: string | undefined) {
  const linked =
    link.has(`${GLOBAL_PREFIX}name`) || link.has(`${GLOBAL_PREFIX}type`);
  return linked || kept === undefined ? link : new URLSearchParams(kept);
}
