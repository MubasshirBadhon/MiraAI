import { extractBudgetFromText } from "./engine";
import type { BuyingStyle } from "./types";
import { clampNumber } from "./utils";

const INTEREST_KEYWORDS: Record<string, string[]> = {
  audio: ["headphone", "speaker", "music", "sound", "audio", "podcast"],
  travel: ["travel", "trip", "flight", "backpack", "carry-on", "packing", "holiday"],
  workspace: ["desk", "work", "keyboard", "laptop", "office", "notebook", "monitor"],
  home: ["home", "lamp", "blanket", "bedroom", "living room", "kitchen"],
  coffee: ["coffee", "espresso", "pour-over", "brew", "tea"],
  outdoor: ["hiking", "outdoor", "camping", "rain", "jacket", "trail"],
  accessories: ["watch", "sunglasses", "gift", "jewellery", "jewelry"],
  wellness: ["sleep", "relax", "stress", "weighted", "wellness"],
};

export interface PreferenceUpdate {
  style: Partial<BuyingStyle>;
  memories: Record<string, unknown>;
  detectedBudget: number | null;
}

/**
 * Lightweight, privacy-friendly preference extraction. Runs locally (no extra
 * LLM call) and only writes explicit signals — never guesses sensitive traits.
 */
export function inferPreferences(
  message: string,
  current: BuyingStyle,
  existingMemories: Record<string, unknown> = {},
): PreferenceUpdate {
  const lower = message.toLowerCase();
  const style: Partial<BuyingStyle> = {};
  const memories: Record<string, unknown> = { ...existingMemories };
  const detectedBudget = extractBudgetFromText(message);

  if (detectedBudget !== null) {
    memories.preferredPrice = detectedBudget;
    style.preferredPrice = detectedBudget;
    memories.budgetContext = `shopper mentioned ${detectedBudget}`;
  }

  const interests = new Set(Array.isArray(current.interests) ? current.interests : []);
  for (const [topic, keywords] of Object.entries(INTEREST_KEYWORDS)) {
    if (keywords.some((k) => lower.includes(k))) {
      interests.add(topic);
      memories[`interest_${topic}`] = true;
    }
  }
  if (interests.size) style.interests = [...interests].slice(0, 10);

  if (/\b(cheap|affordable|budget|deal|discount|value|save)\b/.test(lower)) {
    style.priceSensitivity = clampNumber(current.priceSensitivity + 0.2);
    memories.priceSensitivity = "value-focused";
  }
  if (/\b(best|quality|premium|luxury|durable|craft|designer)\b/.test(lower)) {
    style.priceSensitivity = clampNumber(current.priceSensitivity - 0.15);
    style.brandAffinity = clampNumber(current.brandAffinity + 0.15);
    memories.qualityFocused = true;
  }
  if (/\b(now|today|asap|urgent|quickly|need it)\b/.test(lower)) {
    style.urgency = clampNumber(current.urgency + 0.3);
    memories.shoppingUrgency = "high";
  }
  if (/\b(not sure|maybe|thinking|unsure|later|browsing)\b/.test(lower)) {
    style.decisiveness = clampNumber(current.decisiveness - 0.12);
    memories.decisionStyle = "deliberative";
  }
  if (/\b(ready|decided|just do it|buy it|take it)\b/.test(lower)) {
    style.decisiveness = clampNumber(current.decisiveness + 0.2);
    memories.decisionStyle = "decisive";
  }
  if (/\b(gift|birthday|anniversary|for my)\b/.test(lower)) {
    memories.giftShopping = true;
  }

  return { style, memories, detectedBudget };
}

/** Scope key used by the memory table: logged-in customers beat guest sessions. */
export function buildScopeKey(customerId?: string | null, sessionId?: string): string {
  return customerId ? `cus_${customerId}` : `ses_${sessionId ?? "anonymous"}`;
}
