import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AppConfig } from "../../config/configuration";

interface GenerateOptions {
  systemInstruction: string;
  prompt: string;
  responseSchema?: Record<string, unknown>;
  temperature?: number;
}

/**
 * Appel direct à l'API REST Gemini (pas de SDK) : un seul endpoint, pas de dépendance
 * supplémentaire à maintenir pour ce qui reste un appel HTTP simple.
 */
@Injectable()
export class GeminiClient {
  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  async generateText(options: GenerateOptions): Promise<string> {
    const gemini = this.config.get("gemini", { infer: true });
    if (!gemini.configured) {
      throw new ServiceUnavailableException({
        error: { code: "ASSISTANT_NOT_CONFIGURED", message: "The AI assistant is not configured on this server yet." },
      });
    }

    const generationConfig: Record<string, unknown> = {
      temperature: options.temperature ?? 0.4,
    };
    if (options.responseSchema) {
      generationConfig.responseMimeType = "application/json";
      generationConfig.responseSchema = options.responseSchema;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${gemini.model}:generateContent?key=${gemini.apiKey}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: options.systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: options.prompt }] }],
          generationConfig,
        }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new ServiceUnavailableException({
        error: { code: "ASSISTANT_UPSTREAM_ERROR", message: "The AI assistant is temporarily unavailable. Please try again shortly." },
      });
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new ServiceUnavailableException({
        error: {
          code: "ASSISTANT_UPSTREAM_ERROR",
          message: "The AI assistant is temporarily unavailable. Please try again shortly.",
          details: { status: res.status, body: body.slice(0, 500) },
        },
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new ServiceUnavailableException({
        error: { code: "ASSISTANT_EMPTY_RESPONSE", message: "The AI assistant returned an empty response." },
      });
    }
    return text;
  }
}
