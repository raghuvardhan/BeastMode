/** Parses user input into a finite number, or undefined for blank/invalid input. */
export function toNum(v: string | number | undefined | null): number | undefined {
  if (v === undefined || v === null) return undefined;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Parses and clamps, falling back when the input isn't a number. */
export function toClamped(v: string, lo: number, hi: number, fallback: number): number {
  const n = toNum(v);
  return n === undefined ? fallback : clamp(n, lo, hi);
}
