/** A catalogue item after normalisation — the shape the sales engine consumes. */
export interface NormalizedProduct {
  externalId: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  imageUrl?: string | null;
  url?: string | null;
  sku?: string | null;
  categories: string[];
  tags: string[];
  stock?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
  attributes: Record<string, unknown>;
  active: boolean;
}

export interface ImportResult {
  products: NormalizedProduct[];
  errors: Array<{ row?: number; message: string }>;
  skipped: number;
}

export interface Connector {
  readonly id: string;
  readonly label: string;
  fetchProducts(): Promise<ImportResult>;
  testConnection(): Promise<{ ok: boolean; message: string }>;
}

export function stripHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(String(value ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((v) => (typeof v === "string" ? v : stripHtml((v as Record<string, unknown>)?.name)))
      .filter(Boolean)
      .map((v) => String(v).trim())
      .slice(0, 20);
  }
  if (typeof value === "string" && value.trim()) {
    return value.split(/[,|;]/).map((v) => v.trim()).filter(Boolean).slice(0, 20);
  }
  return [];
}

export function makeExternalId(value: unknown, fallback: string): string {
  const id = String(value ?? "").trim();
  return id || fallback;
}
