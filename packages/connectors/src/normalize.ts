import {
  asStringArray,
  makeExternalId,
  stripHtml,
  toNumber,
  type ImportResult,
  type NormalizedProduct,
} from "./types";

/** Alias map for CSV/JSON imports — merchants rarely agree on column names. */
const ALIASES: Record<string, string[]> = {
  externalId: ["externalid", "external_id", "id", "sku", "productid", "product_id"],
  title: ["title", "name", "product", "productname", "product_name", "item"],
  description: ["description", "desc", "summary", "body", "details"],
  price: ["price", "cost", "amount", "currentprice", "current_price", "saleprice"],
  compareAtPrice: ["compareatprice", "compare_at_price", "oldprice", "was", "listprice", "rrp"],
  currency: ["currency", "curr", "code"],
  imageUrl: ["imageurl", "image_url", "image", "img", "photo", "thumbnail"],
  url: ["url", "link", "producturl", "product_url", "permalink"],
  sku: ["sku", "code", "variant"],
  categories: ["categories", "category", "collection", "type"],
  tags: ["tags", "tag", "labels"],
  stock: ["stock", "stockquantity", "stock_quantity", "inventory", "quantity"],
  rating: ["rating", "average_rating", "averagerating", "stars"],
  reviewCount: ["reviewcount", "review_count", "reviews", "ratingcount"],
};

function pick(row: Record<string, unknown>, field: keyof typeof ALIASES): unknown {
  for (const alias of ALIASES[field]) {
    const found = Object.entries(row).find(([key]) => key.toLowerCase().replace(/[\s_\-]/g, "") === alias.replace(/[\s_\-]/g, ""));
    if (found && found[1] !== "" && found[1] !== null && found[1] !== undefined) return found[1];
  }
  return undefined;
}

export function normalizeGenericRow(
  row: Record<string, unknown>,
  index: number,
  errors: ImportResult["errors"],
): NormalizedProduct | null {
  const title = stripHtml(pick(row, "title"));
  const price = toNumber(pick(row, "price"), 0);
  if (!title || price <= 0) {
    errors.push({ row: index, message: `Missing title or invalid price (${title || "no title"})` });
    return null;
  }

  const externalIdRaw = pick(row, "externalId") ?? pick(row, "sku");
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return {
    externalId: makeExternalId(externalIdRaw, `${slug}-${index + 1}`),
    title,
    description: stripHtml(pick(row, "description")).slice(0, 4000),
    price,
    compareAtPrice: pick(row, "compareAtPrice") ? toNumber(pick(row, "compareAtPrice"), 0) || null : null,
    currency: String(pick(row, "currency") ?? "USD").toUpperCase(),
    imageUrl: pick(row, "imageUrl") ? String(pick(row, "imageUrl")) : null,
    url: pick(row, "url") ? String(pick(row, "url")) : null,
    sku: pick(row, "sku") ? String(pick(row, "sku")) : null,
    categories: asStringArray(pick(row, "categories")),
    tags: asStringArray(pick(row, "tags")),
    stock: pick(row, "stock") !== undefined ? toNumber(pick(row, "stock"), 0) : null,
    rating: pick(row, "rating") ? toNumber(pick(row, "rating"), 0) || null : null,
    reviewCount: pick(row, "reviewCount") ? toNumber(pick(row, "reviewCount"), 0) || null : null,
    attributes: Object.fromEntries(
      Object.entries(row).filter(([key]) => !Object.values(ALIASES).some((list) => list.includes(key.toLowerCase()))),
    ),
    active: true,
  };
}

export function dedupe(products: NormalizedProduct[]): NormalizedProduct[] {
  const seen = new Set<string>();
  return products.filter((p) => {
    if (seen.has(p.externalId)) return false;
    seen.add(p.externalId);
    return true;
  });
}
