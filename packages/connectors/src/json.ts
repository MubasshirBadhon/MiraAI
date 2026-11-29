import { dedupe, normalizeGenericRow } from "./normalize";
import type { ImportResult } from "./types";

/** Accepts a bare array, `{ products: [...] }`, or `{ data: [...] }`. */
export function importJson(text: string): ImportResult {
  const errors: ImportResult["errors"] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {
      products: [],
      errors: [{ message: `Invalid JSON: ${error instanceof Error ? error.message : "parse error"}` }],
      skipped: 0,
    };
  }

  const rows = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as Record<string, unknown>)?.products)
      ? ((parsed as Record<string, unknown>).products as unknown[])
      : Array.isArray((parsed as Record<string, unknown>)?.data)
        ? ((parsed as Record<string, unknown>).data as unknown[])
        : [];

  if (!rows.length) {
    return { products: [], errors: [{ message: "Expected an array of products" }], skipped: 0 };
  }

  const products = rows
    .map((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        errors.push({ row: index + 1, message: "Row is not an object" });
        return null;
      }
      return normalizeGenericRow(item as Record<string, unknown>, index + 1, errors);
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return { products: dedupe(products), errors, skipped: errors.length };
}
