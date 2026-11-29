export function clampNumber(value: number, min = 0, max = 1): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Merge partial style updates without ever producing NaN or out-of-range values. */
export function mergeStyle(
  current: Record<string, unknown>,
  patch: Partial<Record<keyof import("./types").BuyingStyle, number | string[] | null>>,
) {
  const result: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    result[key] = typeof value === "number" ? clampNumber(value) : value;
  }
  return result;
}
