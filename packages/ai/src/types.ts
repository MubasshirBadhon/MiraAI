/** Core domain types shared by the sales engine, API and widget. */

export const SALES_TECHNIQUES = [
  "SCARCITY",
  "SOCIAL_PROOF",
  "FUTURE_PACING",
  "LOSS_AVERSION",
  "ANCHORING",
  "AUTHORITY",
  "URGENCY",
  "RECIPROCITY",
] as const;

export type SalesTechnique = (typeof SALES_TECHNIQUES)[number];

export interface SalesProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  imageUrl?: string | null;
  url?: string | null;
  sku?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  stock?: number | null;
  tags?: string[];
  categories?: string[];
  featured?: boolean;
}

export interface BudgetState {
  /** Monthly/visit spending ceiling in minor-friendly major units. `null` = unknown. */
  limit: number | null;
  /** Amount already committed to the cart this visit. */
  spent: number;
  /** limit - spent, or null when limit is unknown. */
  remaining: number | null;
  currency: string;
}

export interface BuyingStyle {
  /** 0 = needs reassurance, 1 = decides instantly. */
  decisiveness: number;
  /** 0 = quality-first, 1 = deal-first. */
  priceSensitivity: number;
  /** 0 = browsing, 1 = ready now. */
  urgency: number;
  /** 0 = practical, 1 = brand/design-led. */
  brandAffinity: number;
  interests: string[];
  preferredPrice?: number | null;
}

export const DEFAULT_BUYING_STYLE: BuyingStyle = {
  decisiveness: 0.5,
  priceSensitivity: 0.4,
  urgency: 0.3,
  brandAffinity: 0.4,
  interests: [],
  preferredPrice: null,
};

export interface TenantAiConfig {
  name: string;
  personality: string;
  greeting: string;
  currency: string;
  techniques: SalesTechnique[];
  autoMinimize: boolean;
  primaryColor: string;
  avatar: string;
}

export const DEFAULT_AI_CONFIG: TenantAiConfig = {
  name: "Mira",
  personality: "Warm, concise, and genuinely helpful — like a brilliant friend who knows the catalogue inside out.",
  greeting: "Hi! I'm Mira. What are you looking for today?",
  currency: "USD",
  techniques: ["SOCIAL_PROOF", "SCARCITY", "FUTURE_PACING", "LOSS_AVERSION"],
  autoMinimize: true,
  primaryColor: "#7C5CFC",
  avatar: "🤖",
};

export interface ConversationTurn {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface EngineAction {
  type: "add_to_cart" | "open_product" | "open_checkout" | "set_budget";
  productId?: string;
  quantity?: number;
  url?: string;
  budget?: number;
}

export interface Recommendation {
  productId: string;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
  stock?: number | null;
  currency: string;
  imageUrl?: string | null;
  url?: string | null;
  reason: string;
  technique: SalesTechnique;
  /** Short spoken line the widget can highlight alongside the card. */
  talkTrack: string;
}

export interface EngineMeta {
  provider: string;
  model: string;
  latencyMs: number;
  tokensUsed: number;
  fallback: boolean;
  error?: string;
}

export interface EngineResult {
  reply: string;
  recommendation: Recommendation | null;
  techniques: SalesTechnique[];
  budget: BudgetState;
  actions: EngineAction[];
  /** Signal the widget to collapse back to the floating button. */
  shouldMinimize: boolean;
  meta: EngineMeta;
}

export interface EngineInput {
  tenantId: string;
  sessionId: string;
  message: string;
  history: ConversationTurn[];
  products: SalesProduct[];
  budget: BudgetState;
  style: BuyingStyle;
  config: TenantAiConfig;
  /** Product ids already recommended in this conversation (avoids repetition). */
  recommendedProductIds?: string[];
  memories?: Record<string, unknown>;
  /** Shopper attached a photo to their message (MVP acknowledges it; no vision analysis). */
  hasImage?: boolean;
  customer?: { name?: string | null; email?: string | null } | null;
  /** Turn index, used to rotate techniques deterministically in fallback mode. */
  turnIndex?: number;
}

export interface LlmCompletion {
  text: string;
  tokensUsed?: number;
}

export interface LlmRequest {
  system: string;
  messages: ConversationTurn[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface LLMProvider {
  readonly id: string;
  readonly model: string;
  complete(request: LlmRequest): Promise<LlmCompletion>;
}
