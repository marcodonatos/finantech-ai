
import { GoogleGenAI } from "@google/genai";

import { ASSISTANT_CONFIG } from "../config/assistantConfig";

// ==========================================
// 1. CONTRATO DO PROVEDOR
// ==========================================

export interface AssistantProviderRequest {
  readonly prompt: string;
  readonly systemInstruction: string;
  readonly signal: AbortSignal;
}

export interface AssistantProvider {
  isConfigured(): boolean;

  generate(
    request: AssistantProviderRequest
  ): Promise<string>;
}

// ==========================================
// 2. PROVEDOR GOOGLE GEMINI
// ==========================================

export const geminiAssistantProvider: AssistantProvider =
  Object.freeze({
    isConfigured(): boolean {
      return Boolean(
        process.env.GEMINI_API_KEY?.trim()
      );
    },

    async generate({
      prompt,
      systemInstruction,
      signal,
    }: AssistantProviderRequest): Promise<string> {
      signal.throwIfAborted();

      const apiKey =
        process.env.GEMINI_API_KEY?.trim();

      if (!apiKey) {
        throw Object.assign(
          new Error("Provedor de IA não configurado."),
          { status: 503 }
        );
      }

      const ai = new GoogleGenAI({
        apiKey,
      });

      const response =
        await ai.models.generateContent({
          model:
            process.env.GEMINI_MODEL?.trim() ||
            "gemini-3.5-flash-lite",

          contents: prompt,

          config: {
            systemInstruction,

            maxOutputTokens:
              ASSISTANT_CONFIG.maxOutputTokens,

            abortSignal: signal,

            temperature:
              ASSISTANT_CONFIG.temperature,
          },
        });

      signal.throwIfAborted();

      return response.text?.trim() ?? "";
    },
  });
