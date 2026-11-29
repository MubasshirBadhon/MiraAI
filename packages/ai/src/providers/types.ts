import type { LLMProvider, LlmCompletion, LlmRequest } from "../types";

/** Minimal OpenAI-compatible chat-completions provider (Groq, OpenAI, OpenRouter…). */
export class OpenAICompatibleProvider implements LLMProvider {
  readonly id: string;
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(opts: {
    id: string;
    model: string;
    apiKey: string;
    baseUrl: string;
    timeoutMs?: number;
  }) {
    this.id = opts.id;
    this.model = opts.model;
    this.apiKey = opts.apiKey;
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.timeoutMs = opts.timeoutMs ?? 12_000;
  }

  async complete(request: LlmRequest): Promise<LlmCompletion> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          temperature: request.temperature ?? 0.7,
          max_tokens: request.maxTokens ?? 600,
          messages: [
            { role: "system", content: request.system },
            ...request.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
          ...(request.jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`${this.id} ${response.status}: ${body.slice(0, 300)}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { completion_tokens?: number; total_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content ?? "";
      if (!text) throw new Error(`${this.id} returned an empty completion`);
      return {
        text,
        tokensUsed: data.usage?.completion_tokens ?? data.usage?.total_tokens,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
