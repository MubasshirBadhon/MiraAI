import { dedupe, normalizeGenericRow } from "./normalize";
import type { ImportResult } from "./types";

/** RFC-4180-ish parser: quoted fields, escaped quotes, CRLF and embedded newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export function importCsv(text: string): ImportResult {
  const errors: ImportResult["errors"] = [];
  const table = parseCsv(text.replace(/^\uFEFF/, ""));
  if (table.length < 2) return { products: [], errors: [{ message: "CSV needs a header and at least one row" }], skipped: 0 };

  const [header, ...dataRows] = table;
  const products = dataRows
    .map((cells, index) => {
      const row = Object.fromEntries((header ?? []).map((h, i) => [h.trim(), cells[i] ?? ""]));
      return normalizeGenericRow(row, index + 1, errors);
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return { products: dedupe(products), errors, skipped: errors.length };
}
