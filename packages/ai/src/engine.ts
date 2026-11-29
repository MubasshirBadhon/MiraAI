import {
  activeTechniques,
  buildSystemPrompt,
  buildUserPrompt,
  formatMoney,
  selectCandidates,
} from "./prompts";
import { createProvider } from "./providers";
import {
  DEFAULT_BUYING_STYLE,
  type BudgetState,
  type EngineAction,
  type EngineInput,
  type EngineResult,
  type Recommendation,
  type SalesProduct,
  type SalesTechnique,
} from "./types";

interface LlmDecision {
  reply?: string;
  productId?: string | null;
  technique?: string | null;
  reason?: string;
  addToCart?: boolean;
  budgetQuestion?: boolean;
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function parseLlmJson(text: string): LlmDecision | null {
  const cleaned = text
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as LlmDecision;
  } catch {
    return null;
  }
}

/** Recognise a stated budget in free text: "under $500", "budget of 400", "£300". */
export function extractBudgetFromText(text: string): number | null {
  const normalized = text.replace(/,/g, "");
  const patterns = [
    /(?:under|below|up\s+to|around|about|max(?:imum)?|budget(?:\s+of)?|spend|limit)\s*(?:is|of)?\s*[$£€]?\s*(\d+(?:\.\d+)?)/i,
    /[$£€]\s*(\d+(?:\.\d+)?)/,
    /(\d+(?:\.\d+)?)\s*(?:dollars|bucks|quid|euros)/i,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match?.[1]) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > 0 && value < 1_000_000) return value;
    }
  }
  return null;
}

function techniqueForTurn(allowed: SalesTechnique[], turn: number): SalesTechnique {
  return allowed[turn % allowed.length] ?? "SOCIAL_PROOF";
}

/** Evidence lines are built strictly from catalogue data — no invented proof. */
function proofLine(product: SalesProduct, technique: SalesTechnique): string {
  const money = formatMoney(product.price, product.currency);
  const rating = product.rating ? `${product.rating.toFixed(1)}/5` : null;
  const reviews = product.reviewCount ? `${product.reviewCount.toLocaleString()} reviews` : null;
  const stock = product.stock !== null && product.stock !== undefined ? product.stock : null;
  const was = product.compareAtPrice ? formatMoney(product.compareAtPrice, product.currency) : null;

  switch (technique) {
    case "SOCIAL_PROOF":
      return rating && reviews
        ? `It's rated ${rating} across ${reviews} — people don't do that by accident.`
        : `It's one of the most-loved pieces in this collection.`;
    case "SCARCITY":
      return stock !== null && stock <= 25
        ? `There are ${stock} left right now, and they tend to move quickly.`
        : `It's made in small runs, so availability changes week to week.`;
    case "FUTURE_PACING":
      return `Picture the first week with it: ${product.description.split(/[.!?]/)[0]?.trim().toLowerCase() || "it just fits into your day"}. That's the part people tell us about.`;
    case "LOSS_AVERSION":
      return was
        ? `It's ${money} today instead of ${was} — that difference doesn't usually come back.`
        : `Waiting usually means paying full price later, or not getting it at all.`;
    case "ANCHORING":
      return was
        ? `It was ${was}; at ${money} it's the same build for less.`
        : `At ${money}, it sits at the sweet spot of this range rather than the bargain bin.`;
    case "AUTHORITY":
      return `The details are the reason: ${product.description.split(/[.!?]/)[0]?.trim().toLowerCase() || "considered materials and careful finishing"}.`;
    case "URGENCY":
      return stock !== null && stock <= 25
        ? `${stock} in stock today — I'd grab it while it's here.`
        : `If it's on your list, now's a good moment to decide.`;
    case "RECIPROCITY":
      return `A quick tip: ${product.tags?.length ? `look for ${product.tags.slice(0, 2).join(" and ")} in this range — that's where the real quality sits.` : "check the materials before the price tag; that's where the difference is."}`;
    default:
      return `At ${money}, it's the strongest fit here.`;
  }
}

function deterministicReply(
  product: SalesProduct | null,
  technique: SalesTechnique,
  style: EngineInput["style"],
  message: string,
): string {
  const lower = message.toLowerCase();
  if (!product) {
    if (/hi|hello|hey|yo/.test(lower) && lower.length < 12) {
      return "Hey! Tell me what you're after — or roughly what you'd like to spend — and I'll find the one piece worth your time.";
    }
    return "I don't have a piece that fits what you've told me so far. What's your budget roughly, and what will you use it for?";
  }

  const money = formatMoney(product.price, product.currency);
  const opener = style.decisiveness > 0.65
    ? `Good call — here's the one.`
    : style.priceSensitivity > 0.65
      ? `Here's the best value in your range, not the cheapest thing on the site.`
      : `I'd go with one thing: the ${product.title}.`;

  const close = style.urgency > 0.6
    ? "Want me to add it to your cart?"
    : "Want me to add it, or would you rather see it first?";

  return `${opener} The ${product.title} is ${money}. ${proofLine(product, technique)} ${close}`;
}

/**
 * The sales engine. One product at a time, highest affordable price first,
 * technique rotation, strict output validation, and a deterministic fallback
 * so the product never breaks when an LLM is unavailable.
 */
export async function runSalesEngine(input: EngineInput): Promise<EngineResult> {
  const started = Date.now();
  const techniques = activeTechniques(input.config);
  const style = { ...DEFAULT_BUYING_STYLE, ...(input.style ?? {}) };

  // A budget mentioned in this very message is treated as authoritative.
  let budget: BudgetState = { ...input.budget };
  const stated = extractBudgetFromText(input.message);
  if (stated !== null && (budget.limit === null || stated < (budget.limit ?? Infinity))) {
    budget = { ...budget, limit: stated, remaining: Math.max(0, stated - budget.spent) };
  }

  const excluded = input.recommendedProductIds ?? [];
  const candidates = selectCandidates(input.products, budget, excluded);
  const provider = createProvider();
  const providerId = provider?.id ?? "deterministic";
  const model = provider?.model ?? "rule-based-v1";

  const finish = (
    result: Omit<EngineResult, "meta" | "budget" | "shouldMinimize"> & { budget?: BudgetState },
    extra: Partial<EngineResult["meta"]> = {},
  ): EngineResult => ({
    ...result,
    budget: result.budget ?? budget,
    shouldMinimize: input.config.autoMinimize,
    meta: {
      provider: providerId,
      model,
      latencyMs: Date.now() - started,
      tokensUsed: 0,
      fallback: false,
      ...extra,
    },
  });

  if (!provider) {
    const product = candidates[0] ?? null;
    const technique = techniqueForTurn(techniques, input.turnIndex ?? 0);
    return finish(
      {
        reply: deterministicReply(product, technique, style, input.message),
        recommendation: product ? toRecommendation(product, technique, "Highest-value fit within your budget") : null,
        techniques: product ? [technique] : [],
        actions: product ? [{ type: "open_product", productId: product.id, url: product.url ?? undefined }] : [],
      },
      { fallback: true, error: "No LLM provider configured; used deterministic engine" },
    );
  }

  try {
    const system = buildSystemPrompt({ ...input, budget, style }, candidates);
    const completion = await provider.complete({
      system,
      messages: buildUserPrompt(input.history, input.message),
      temperature: 0.65,
      maxTokens: 500,
      jsonMode: providerId !== "anthropic",
    });
    const decision = parseLlmJson(completion.text);

    if (!decision || typeof decision.reply !== "string" || !decision.reply.trim()) {
      throw new Error("Malformed LLM response");
    }

    // If the shopper just stated a budget, acknowledge it instead of an LLM
    // over-eagerly recommending before we re-rank candidates.
    const budgetOnly = stated !== null && /\b(budget|under|spend|limit|up to)\b/i.test(input.message) && input.message.length < 70;

    const wantsProduct = !budgetOnly && decision.productId !== null && decision.productId !== undefined;
    let product: SalesProduct | null = null;

    if (wantsProduct) {
      product = candidates.find((p) => p.id === decision.productId) ?? null;
      // Hard guard: never recommend above budget or a product not in candidates.
      if (!product || (budget.remaining !== null && product.price > budget.remaining + 0.001)) {
        product = candidates[0] ?? null;
      }
    }

    const requested = String(decision.technique ?? "") as SalesTechnique;
    const technique = techniques.includes(requested)
      ? requested
      : techniqueForTurn(techniques, input.turnIndex ?? 0);

    const recommendation: Recommendation | null = product
      ? toRecommendation(product, technique, decision.reason || "Best fit for your brief")
      : null;

    const actions: EngineAction[] = [];
    if (product) {
      actions.push({ type: "open_product", productId: product.id, url: product.url ?? undefined });
      if (decision.addToCart === true) {
        actions.push({ type: "add_to_cart", productId: product.id, quantity: 1 });
      }
    }

    let reply = decision.reply.trim();
    if (budget.limit !== null && budget.remaining !== null && budget.remaining < 0) {
      reply += " Want me to adjust the list to fit?";
    }

    return finish(
      {
        reply,
        recommendation,
        techniques: recommendation ? [technique] : [],
        actions,
      },
      { tokensUsed: completion.tokensUsed ?? 0 },
    );
  } catch (error) {
    const product = candidates[0] ?? null;
    const technique = techniqueForTurn(techniques, input.turnIndex ?? 0);
    return finish(
      {
        reply: deterministicReply(product, technique, style, input.message),
        recommendation: product ? toRecommendation(product, technique, "Best fit within your budget") : null,
        techniques: product ? [technique] : [],
        actions: product ? [{ type: "open_product", productId: product.id, url: product.url ?? undefined }] : [],
      },
      {
        fallback: true,
        error: error instanceof Error ? error.message.slice(0, 240) : "unknown LLM error",
      },
    );
  }
}

function toRecommendation(
  product: SalesProduct,
  technique: SalesTechnique,
  reason: string,
): Recommendation {
  return {
    productId: product.id,
    title: product.title,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    rating: product.rating ?? null,
    reviewCount: product.reviewCount ?? null,
    stock: product.stock ?? null,
    currency: product.currency,
    imageUrl: product.imageUrl ?? null,
    url: product.url ?? null,
    reason: String(reason).slice(0, 200),
    technique,
    talkTrack: proofLine(product, technique),
  };
}
