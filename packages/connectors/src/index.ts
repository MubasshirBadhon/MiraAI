export * from "./types";
export * from "./normalize";
export * from "./csv";
export * from "./json";
export * from "./woocommerce";

import { importCsv } from "./csv";
import { importJson } from "./json";
import type { ImportResult } from "./types";

export type ImportFormat = "csv" | "json";

/** Single entry point used by the dashboard's import endpoint. */
export function importCatalogue(content: string, format: ImportFormat): ImportResult {
  return format === "csv" ? importCsv(content) : importJson(content);
}
