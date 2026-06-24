import { GoogleGenAI } from "@google/genai";

/**
 * Thin wrapper around the new @google/genai SDK.
 * Supports the new AQ. auth key format from Google AI Studio.
 * Tries multiple model tiers in order; falls back if quota is exhausted.
 */
export class GeminiClient {
  #ai;
  // Model fallback chain — tries each in order until one succeeds
  #models = [
    "gemini-2.0-flash-lite",   // lightest — highest free quota
    "gemini-2.0-flash",        // standard free model
    "gemini-1.5-flash-latest", // fallback
    "gemini-1.5-flash",        // last resort
  ];

  constructor(apiKey) {
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is missing.\n" +
          "  1. Copy .env.example to .env\n" +
          "  2. Add your free key from https://aistudio.google.com/app/apikey"
      );
    }
    this.#ai = new GoogleGenAI({ apiKey });
  }

  /**
   * Send a prompt and get back a parsed JSON object.
   * Tries each model in the fallback chain on quota/404 errors.
   * @param {string} prompt
   * @param {number} [modelIndex=0]
   * @returns {Promise<object>}
   */
  async generate(prompt, modelIndex = 0) {
    if (modelIndex >= this.#models.length) {
      throw new Error(
        "All Gemini models exhausted quota or failed.\n" +
          "  → Wait a minute and retry, or check https://ai.dev/rate-limit"
      );
    }

    const model = this.#models[modelIndex];

    try {
      const response = await this.#ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.1,  // low temp → deterministic, fewer hallucinations
          responseMimeType: "application/json",
        },
      });

      const text = response.text.trim();
      return this.#extractJSON(text);
    } catch (err) {
      const msg = err.message ?? "";
      const isQuota = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota");
      const isNotFound = msg.includes("404") || msg.includes("not found");

      if (isQuota || isNotFound) {
        console.warn(`⚠️  ${model} failed (${isQuota ? "quota" : "not found"}), trying next model…`);
        await this.#sleep(1000);
        return this.generate(prompt, modelIndex + 1);
      }

      // Transient error — retry once on the same model
      if (modelIndex === 0) {
        console.warn(`⚠️  LLM call failed, retrying once…`);
        await this.#sleep(1500);
        return this.generate(prompt, 0);
      }

      throw new Error(`Gemini API error: ${msg}`);
    }
  }

  /**
   * Strips markdown fences if the model wraps JSON in ```json … ```
   */
  #extractJSON(text) {
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const raw = fenceMatch ? fenceMatch[1].trim() : text;
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error(`Model returned non-JSON output:\n${raw.slice(0, 300)}`);
    }
  }

  #sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}

