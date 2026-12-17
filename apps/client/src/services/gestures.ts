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


export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
