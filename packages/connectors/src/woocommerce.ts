import { dedupe, normalizeGenericRow } from "./normalize";
import {
  asStringArray,
  stripHtml,
  toNumber,
  type Connector,
  type ImportResult,
  type NormalizedProduct,
} from "./types";

export interface WooCommerceOptions {
  /** Store root URL, e.g. https://shop.example.com */
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  currency?: string;
  perPage?: number;
  maxPages?: number;
  timeoutMs?: number;
}

interface WcProduct {
  id: number;
  name?: string;
  slug?: string;
  permalink?: string;
  description?: string;
  short_description?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  sku?: string;
  status?: string;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
  average_rating?: string;
  rating_count?: number;
  categories?: Array<{ name?: string }>;
  tags?: Array<{ name?: string }>;
  images?: Array<{ src?: string }>;
  attributes?: Array<{ name?: string; options?: string[] }>;
}

/** WooCommerce REST API v3 connector — dependency-free, works with Basic Auth over HTTPS. */
export class WooCommerceConnector implements Connector {
  readonly id = "woocommerce";
  readonly label = "WooCommerce";
  private readonly opts: WooCommerceOptions;

  constructor(opts: WooCommerceOptions) {
    if (!opts.baseUrl || !opts.consumerKey || !opts.consumerSecret) {
      throw new Error("WooCommerce connector requires baseUrl, consumerKey and consumerSecret");
    }
    this.opts = opts;
  }

  private get endpoint(): string {
    return `${this.opts.baseUrl.replace(/\/$/, "")}/wp-json/wc/v3`;
  }

  private get authHeader(): string {
    const token = Buffer.from(`${this.opts.consumerKey}:${this.opts.consumerSecret}`).toString("base64");
    return `Basic ${token}`;
  }

  private async request(path: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs ?? 15_000);
    try {
      const response = await fetch(`${this.endpoint}${path}`, {
        headers: {
          Authorization: this.authHeader,
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`WooCommerce ${response.status}: ${(await response.text()).slice(0, 200)}`);
      }
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  async testConnection(): Promise<{ ok: boolean; message: string }> {
    try {
      await this.request("/products?per_page=1&page=1");
      return { ok: true, message: "Connected to WooCommerce" };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : "Connection failed" };
    }
  }

  async fetchProducts(): Promise<ImportResult> {
    const errors: ImportResult["errors"] = [];
    const perPage = Math.min(100, Math.max(1, this.opts.perPage ?? 100));
    const maxPages = this.opts.maxPages ?? 50;
    const all: NormalizedProduct[] = [];

    for (let page = 1; page <= maxPages; page++) {
      let batch: WcProduct[];
      try {
        const response = await this.request(`/products?per_page=${perPage}&page=${page}&status=publish`);
        batch = (await response.json()) as WcProduct[];
      } catch (error) {
        errors.push({ row: page, message: error instanceof Error ? error.message : "Fetch failed" });
        break;
      }
      if (!Array.isArray(batch) || batch.length === 0) break;

      for (const item of batch) {
        const price = toNumber(item.sale_price || item.price || item.regular_price, 0);
        if (!item.name || price <= 0) {
          errors.push({ row: item.id, message: `Skipped #${item.id}: missing name or price` });
          continue;
        }
        const wasPrice = item.sale_price ? toNumber(item.regular_price, 0) || null : null;
        const attributes: Record<string, unknown> = {};
        for (const attr of item.attributes ?? []) {
          if (attr.name) attributes[attr.name] = attr.options ?? [];
        }

        all.push({
          externalId: `wc_${item.id}`,
          title: stripHtml(item.name),
          description: stripHtml(item.short_description || item.description).slice(0, 4000),
          price,
          compareAtPrice: wasPrice,
          currency: this.opts.currency ?? "USD",
          imageUrl: item.images?.[0]?.src ?? null,
          url: item.permalink ?? null,
          sku: item.sku || null,
          categories: asStringArray(item.categories),
          tags: asStringArray(item.tags),
          stock: item.manage_stock
            ? item.stock_quantity ?? 0
            : item.stock_status === "instock"
              ? null
              : 0,
          rating: item.average_rating ? toNumber(item.average_rating, 0) || null : null,
          reviewCount: item.rating_count ?? null,
          attributes,
          active: item.status === "publish",
        });
      }

      if (batch.length < perPage) break;
    }

    return { products: dedupe(all), errors, skipped: errors.length };
  }
}

/** Fallback mapping for merchants who export a raw WooCommerce JSON file. */
export function normalizeWooJson(raw: unknown, index: number, errors: ImportResult["errors"]) {
  if (!raw || typeof raw !== "object") {
    errors.push({ row: index, message: "Invalid product object" });
    return null;
  }
  const row = raw as Record<string, unknown>;
  return normalizeGenericRow(
    {
      id: row.id ? `wc_${row.id}` : undefined,
      title: row.name,
      description: row.short_description || row.description,
      price: row.sale_price || row.price || row.regular_price,
      compare_at_price: row.sale_price ? row.regular_price : undefined,
      image_url: (row.images as Array<{ src?: string }> | undefined)?.[0]?.src,
      url: row.permalink,
      sku: row.sku,
      categories: row.categories,
      tags: row.tags,
      stock: row.stock_quantity,
      rating: row.average_rating,
      review_count: row.rating_count,
    },
    index,
    errors,
  );
}
