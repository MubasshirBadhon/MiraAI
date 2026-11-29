/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  ConsentType,
  ConversationStatus,
  MessageRole,
} from "@prisma/client";

/**
 * Convenience data-access helpers. All of them receive a tenant-bound client
 * from `tenantDb(tenantId)` so isolation is guaranteed by construction.
 */

export async function getOrCreateCustomer(
  db: any,
  input: {
    externalId?: string;
    email?: string;
    name?: string;
    metadata?: Record<string, unknown>;
  },
) {
  if (input.externalId) {
    // findFirst is deliberately used instead of a compound-unique lookup: the
    // tenant extension injects `tenantId` into the where clause, keeping the
    // lookup scoped without needing to know the compound key's shape.
    const found = await db.customer.findFirst({
      where: { externalId: input.externalId },
    });
    if (found) return found;
  }
  return db.customer.create({
    data: {
      externalId: input.externalId ?? null,
      email: input.email ?? null,
      name: input.name ?? null,
      metadata: input.metadata ?? {},
    },
  });
}

export async function getOrCreateConversation(
  db: any,
  input: {
    sessionId: string;
    customerId?: string | null;
    consent?: ConsentType;
    budget?: number | null;
    currency?: string;
  },
) {
  const existing = await db.conversation.findFirst({
    where: { sessionId: input.sessionId },
  });

  if (existing) return existing;

  return db.conversation.create({
    data: {
      sessionId: input.sessionId,
      customerId: input.customerId ?? null,
      consent: input.consent ?? "GUEST",
      budget: input.budget ?? null,
      currency: input.currency ?? "USD",
      status: "ACTIVE",
    },
  });
}

export async function appendMessage(
  db: any,
  input: {
    conversationId: string;
    role: MessageRole;
    content: string;
    recommendation?: unknown;
    actions?: unknown;
    techniques?: string[];
    tokensUsed?: number;
    latencyMs?: number;
  },
) {
  const [message] = await Promise.all([
    db.message.create({
      data: {
        conversationId: input.conversationId,
        role: input.role,
        content: input.content,
        recommendation: (input.recommendation ?? null) as any,
        actions: (input.actions ?? null) as any,
        techniques: input.techniques ?? [],
        tokensUsed: input.tokensUsed,
        latencyMs: input.latencyMs,
      },
    }),
    db.conversation.update({
      where: { id: input.conversationId },
      data: { lastMessageAt: new Date() },
    }),
  ]);
  return message;
}

export async function listMessages(db: any, conversationId: string, limit = 24) {
  const rows = await db.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  return rows.map((m: any) => ({
    role: String(m.role).toLowerCase(),
    content: String(m.content),
    createdAt: m.createdAt,
  }));
}

export async function updateConversationState(
  db: any,
  conversationId: string,
  patch: {
    budget?: number | null;
    spent?: number;
    buyingStyle?: Record<string, unknown>;
    summary?: string | null;
    status?: ConversationStatus;
    consent?: ConsentType;
    customerId?: string | null;
  },
) {
  const data: Record<string, unknown> = {};
  if (patch.budget !== undefined) data.budget = patch.budget;
  if (patch.spent !== undefined) data.spent = patch.spent;
  if (patch.buyingStyle !== undefined) data.buyingStyle = patch.buyingStyle as any;
  if (patch.summary !== undefined) data.summary = patch.summary;
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.consent !== undefined) data.consent = patch.consent;
  if (patch.customerId !== undefined) data.customerId = patch.customerId;
  return db.conversation.update({ where: { id: conversationId }, data });
}

export async function upsertMemory(
  db: any,
  input: {
    scopeKey: string;
    customerId?: string | null;
    key: string;
    value: unknown;
    confidence?: number;
    source?: string;
  },
) {
  const data = {
    scopeKey: input.scopeKey,
    customerId: input.customerId ?? null,
    key: input.key,
    value: input.value as any,
    confidence: input.confidence ?? 0.6,
    source: input.source ?? "conversation",
  };
  const existing = await db.customerMemory.findFirst({
    where: { scopeKey: input.scopeKey, key: input.key },
  });
  if (existing) {
    return db.customerMemory.update({
      where: { id: existing.id },
      data: { value: data.value, confidence: data.confidence, source: data.source },
    });
  }
  return db.customerMemory.create({ data });
}

export async function listMemories(db: any, scopeKey: string) {
  const rows = await db.customerMemory.findMany({
    where: { scopeKey },
    orderBy: { confidence: "desc" },
    take: 40,
  });
  return Object.fromEntries(rows.map((r: any) => [r.key, r.value]));
}

export async function recordConsent(
  db: any,
  input: {
    sessionId?: string;
    customerId?: string;
    type: ConsentType;
    granted?: boolean;
    ip?: string;
    userAgent?: string;
  },
) {
  return db.consentRecord.create({
    data: {
      sessionId: input.sessionId ?? null,
      customerId: input.customerId ?? null,
      type: input.type,
      granted: input.granted ?? true,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    },
  });
}

export async function recordEvent(
  db: any,
  input: { conversationId?: string; type: string; payload?: Record<string, unknown> },
) {
  return db.analyticsEvent.create({
    data: {
      conversationId: input.conversationId ?? null,
      type: input.type,
      payload: (input.payload ?? {}) as any,
    },
  });
}
