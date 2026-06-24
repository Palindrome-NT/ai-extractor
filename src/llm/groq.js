import Groq from "groq-sdk";

/**
 * LLM client using Groq's free API (Llama 3.3 70B / Llama 3.1 8B).
 * Free tier: 30 req/min · 6000 tokens/min · No credit card needed.
 * Get a free key at: https://console.groq.com
 */
export class GroqClient {
  #client;

  // Model fallback chain — tries each in order on failure
  #models = [
    "llama-3.3-70b-versatile",   // best quality, generous free quota
    "llama3-8b-8192",            // fastest, highest quota
    "mixtral-8x7b-32768",        // good fallback
  ];

  constructor(apiKey) {
    if (!apiKey) {
      throw new Error(
        "GROQ_API_KEY is missing.\n" +
          "  1. Get a FREE key at https://console.groq.com (no credit card needed)\n" +
          "  2. Add GROQ_API_KEY=your_key to your .env file"
      );
    }
    this.#client = new Groq({ apiKey });
  }

  /**
   * Send a prompt and get back a parsed JSON object.
   * Falls back through the model list on quota/error.
   * @param {string} prompt
   * @param {number} [modelIndex=0]
   * @returns {Promise<object>}
   */
  async generate(prompt, modelIndex = 0) {
    if (modelIndex >= this.#models.length) {
      throw new Error(
        "All Groq models failed. Wait a moment and retry, or check https://console.groq.com"
      );
    }

    const model = this.#models[modelIndex];

    try {
      const completion = await this.#client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a precise data extraction engine. Always respond with valid JSON only. No markdown, no explanations.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.1,  // low temp → deterministic, fewer hallucinations
        response_format: { type: "json_object" },
      });

      const text = completion.choices[0]?.message?.content?.trim();
      if (!text) throw new Error("Empty response from Groq");

      return this.#extractJSON(text);
    } catch (err) {
      const msg = err.message ?? "";
      const isQuota =
        msg.includes("429") ||
        msg.includes("rate_limit") ||
        msg.includes("quota") ||
        err.status === 429;
      const isModelError =
        msg.includes("model") ||
        msg.includes("404") ||
        err.status === 404;

      if (isQuota || isModelError) {
        console.warn(
          `⚠️  ${model} failed (${isQuota ? "rate limit" : "model error"}), trying next…`
        );
        await this.#sleep(1000);
        return this.generate(prompt, modelIndex + 1);
      }

      throw new Error(`Groq API error: ${msg}`);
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
