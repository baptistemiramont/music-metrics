export function indexOfMax(values: number[]) {
  return values.reduce(
    (best, value, index) => (value > values[best]! ? index : best),
    0,
  );
}

// The points that draw the M of the logo on a curve: its two highest peaks and
// the lowest point between them. The ends of the curve are not peaks.
export function getLogoPoints(values: number[]) {
  const peaks = values
    .map((_, index) => index)
    .filter(
      (index) =>
        index > 0 &&
        index < values.length - 1 &&
        values[index]! > values[index - 1]! &&
        values[index]! >= values[index + 1]!,
    )
    .sort((a, b) => values[b]! - values[a]!)
    .slice(0, 2)
    .sort((a, b) => a - b);

  const [left, right] = peaks;
  if (left === undefined || right === undefined) {
    return peaks;
  }
  const between = values.slice(left, right + 1);
  const trough = left + between.indexOf(Math.min(...between));
  return [left, trough, right];
}
