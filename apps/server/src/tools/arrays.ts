import { logger } from "./logger";

export const minOfArray = <T>(array: T[], fn: (item: T) => number) => {
  if (array.length === 0) {
    return null;
  }

  let minIndex = 0;
  let min = fn(array[0]!);
  for (let i = 1; i < array.length; i += 1) {
    const value = fn(array[i]!);
    if (value < min) {
      min = value;
      minIndex = i;
    }
  }
  return { min, minIndex };
};

export function chunk<T>(array: T[], chunkSize: number) {
  if (chunkSize <= 0) {
    logger.warn("Chunk size of 0 given to the chunk util");
    return [array];
  }
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    const currentChunk = array.slice(i, i + chunkSize);
    chunks.push(currentChunk);
  }
  return chunks;
}

export function uniq<T>(array: T[]) {
  const uniqd: T[] = [];
  const seen = new Set<T>();

  for (const item of array) {
    if (seen.has(item)) {
      continue;
    }
    uniqd.push(item);
    seen.add(item);
  }
  return uniqd;
}

export function uniqBy<T>(source: T[], getId: (item: T) => string): T[] {
  const final: T[] = [];
  const alreadyAdded = new Set<string>();

  for (const item of source) {
    const itemId = getId(item);
    if (alreadyAdded.has(itemId)) {
      continue;
    }
    alreadyAdded.add(itemId);
    final.push(item);
  }

  return final;
}

export function compact<T>(array: Array<T>): Array<NonNullable<T>> {
  return array.filter((item): item is NonNullable<T> => item != null);
}
