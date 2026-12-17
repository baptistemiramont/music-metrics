// The gestures of the app on a phone: the glides of a finger, where they
// apply, and the motion that follows them.

export interface Point {
  x: number;
  y: number;
}

// Where a glide started, and how far the finger went from there.
export interface Glide {
  start: Point;
  dx: number;
  dy: number;
}

// A step: 1 forward, to the next tab or a page that comes from the right,
// -1 backward, 0 none.
export type Direction = -1 | 0 | 1;

// The band at each edge of the screen, in pixels, where the browser and the
// system have their own gestures, and the app its back gesture.
const EDGE = 20;

// How far the finger goes sideways to reach the neighbouring tab.
const SWIPE_THRESHOLD = 60;

export function fromLeftEdge(start: Point) {
  return start.x <= EDGE;
}

function fromAnEdge(start: Point, width: number) {
  return fromLeftEdge(start) || start.x >= width - EDGE;
}

// A swipe between the tabs is clear-cut: past the threshold, twice as
// horizontal as vertical, and away from the edges.
export function swipeDirection(
  { start, dx, dy }: Glide,
  width: number,
): Direction {
  if (
    fromAnEdge(start, width) ||
    Math.abs(dx) < SWIPE_THRESHOLD ||
    Math.abs(dx) < 2 * Math.abs(dy)
  ) {
    return 0;
  }
  return dx < 0 ? 1 : -1;
}

// How far the finger goes to the right, from the left edge, to go back.
const BACK_THRESHOLD = 80;

// How far the finger goes down, the page at its top, to refresh.
const PULL_THRESHOLD = 70;

// Where the sign of the pull stops coming down, in pixels.
export const PULL_MAX = 64;

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

// How far the back gesture went, from 0 to 1: the share of its threshold the
// finger went to the right, from the left edge, more horizontally than
// vertically. 0 for any other glide.
export function backProgress({ start, dx, dy }: Glide) {
  return fromLeftEdge(start) && dx > 0 && dx > Math.abs(dy)
    ? clamp(dx / BACK_THRESHOLD)
    : 0;
}

export function isBack(glide: Glide) {
  return backProgress(glide) >= 1;
}

function goesDown({ dx, dy }: Glide) {
  return dy > 0 && dy > Math.abs(dx);
}

// How far the pull went, from 0 to 1: the share of its threshold the finger
// went down, more vertically than horizontally. 0 for any other glide.
export function pullProgress(glide: Glide) {
  return goesDown(glide) ? clamp(glide.dy / PULL_THRESHOLD) : 0;
}

export function isPull(glide: Glide) {
  return pullProgress(glide) >= 1;
}

// How far the sign of the pull comes down: half the way of the finger, up to
// its limit.
export function pullDescent(glide: Glide) {
  return goesDown(glide) ? Math.min(PULL_MAX, glide.dy / 2) : 0;
}

// Whether the app runs installed on the home screen, where the browser leaves
// its gestures out: Safari tells it by standalone, the others by the display
// mode.
export function isInstalled(
  navigator: Navigator,
  window: Pick<Window, "matchMedia">,
) {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches
  );
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
