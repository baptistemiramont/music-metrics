// Told when no artist era was found
export const NO_ARTIST_ERA =
  "No artist has led your listening for 3 months or more yet";

// "2 days", "same day"
export const delayText = (days: number) =>
  days === 0 ? "same day" : `${days} day${days === 1 ? "" : "s"}`;

// The text with a capital first letter, to open a line
export const capitalized = (text: string) =>
  text.replace(/^./, (first) => first.toUpperCase());
