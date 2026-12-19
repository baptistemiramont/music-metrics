// The first letter of a name, in capital, as the picture of its account: a
// letter made of two code units, as an emoji, stays whole
export function initialOf(name: string) {
  return (Array.from(name)[0] ?? "").toUpperCase();
}

export function getFirstListenedAt(date: Date) {
  date.setDate(date.getDate() - 1);
  return date;
}
