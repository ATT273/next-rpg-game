export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
export function getRandomThree(min: number, max: number): number[] | null {
  if (max - min + 1 < 3) {
    return null;
  }

  const result = new Set<number>();

  while (result.size < 3) {
    const num = Math.floor(Math.random() * (max - min + 1)) + min;
    result.add(num);
  }

  return Array.from(result);
}

export function getRandomIndex(size: number) {
  if (size <= 0) return -1;
  return Math.floor(Math.random() * size);
}

/** Subtracts decimals without floating-point noise (0.35 - 0.3 = 0.04999999999999999 -> 0.05) */
export function subtractDecimal(a: number, b: number, decimals = 4) {
  return Number((a - b).toFixed(decimals));
}
