import type { LLMProvider } from "../types";
import { OpenAICompatibleProvider } from "./types";

export { OpenAICompatibleProvider };

export type ProviderName = "groq" | "openai" | "openrouter" | "anthropic" | "deterministic";

/**
 * Provider factory. Defaults to Groq's free tier and can be switched with a
 * single environment variable — no application code changes required.
 */
export function createProvider(name?: string): LLMProvider | null {
  const provider = (name ?? process.env.LLM_PROVIDER ?? "groq").toLowerCase() as ProviderName;

  switch (provider) {
    case "groq": {
      const key = process.env.GROQ_API_KEY;
      if (!key) return null;
      return new OpenAICompatibleProvider({
        id: "groq",
        model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
        apiKey: key,
        baseUrl: "https://api.groq.com/openai/v1",
      });
    }
    case "openai": {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return null;
      return new OpenAICompatibleProvider({
        id: "openai",
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        apiKey: key,
        baseUrl: "https://api.openai.com/v1",
      });
    }
    case "openrouter": {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) return null;
      return new OpenAICompatibleProvider({
        id: "openrouter",
        model: process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.3-70b-instruct",
        apiKey: key,
        baseUrl: "https://openrouter.ai/api/v1",
      });
    }
    case "anthropic": {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key) return null;
      return new AnthropicProvider(key, process.env.ANTHROPIC_MODEL ?? "claude-3-5-haiku-latest");
    }
    case "deterministic":
      return null;
    default:
      return null;
  }
}

/** Anthropic's native messages API (kept dependency-free via fetch). */
class AnthropicProvider implements LLMProvider {
  readonly id = "anthropic";
  readonly model: string;
  private readonly key: string;

  constructor(key: string, model: string) {
    this.key = key;
    this.model = model;
  }

  async complete(request: import("../types").LlmRequest) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": this.key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: request.maxTokens ?? 600,
          temperature: request.temperature ?? 0.7,
          system: request.system,
          messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`anthropic ${response.status}: ${(await response.text()).slice(0, 300)}`);
      const data = (await response.json()) as {
        content?: Array<{ type: string; text?: string }>;
        usage?: { output_tokens?: number };
      };
      const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
      return { text, tokensUsed: data.usage?.output_tokens };
    } finally {
      clearTimeout(timer);
    }
  }
}
