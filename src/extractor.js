import path from "path";
import { GeminiClient } from "./llm/gemini.js";
import { GroqClient } from "./llm/groq.js";
import { parse as parsePDF } from "./parsers/pdfParser.js";
import { parse as parseHTML } from "./parsers/htmlParser.js";
import { parse as parseText } from "./parsers/textParser.js";
import { buildPrompt as resumePrompt } from "./prompts/resume.js";
import { buildPrompt as invoicePrompt } from "./prompts/invoice.js";
import { buildPrompt as researchPrompt } from "./prompts/research.js";
import { validate as validateResume } from "./validators/resumeSchema.js";
import { validate as validateInvoice } from "./validators/invoiceSchema.js";
import { validate as validateResearch } from "./validators/researchSchema.js";

// ── Supported types and file formats ─────────────────────────────────────────

const DOCUMENT_TYPES = ["resume", "invoice", "research"];

const PARSERS = {
  ".pdf": parsePDF,
  ".html": parseHTML,
  ".htm": parseHTML,
  ".txt": parseText,
  ".md": parseText,
};

const PROMPTS = {
  resume: resumePrompt,
  invoice: invoicePrompt,
  research: researchPrompt,
};

const VALIDATORS = {
  resume: validateResume,
  invoice: validateInvoice,
  research: validateResearch,
};

// ── Extractor class ───────────────────────────────────────────────────────────

export class Extractor {
  #llm;
  #provider;

  /**
   * Auto-selects the LLM backend:
   *   - Pass { groqKey } → Groq (Llama 3.3)
   *   - Pass { geminiKey } → Gemini (2.0 Flash)
   * @param {{ groqKey?: string, geminiKey?: string }} keys
   */
  constructor({ groqKey, geminiKey } = {}) {
    if (groqKey) {
      this.#llm = new GroqClient(groqKey);
      this.#provider = "Groq (Llama 3.3 70B) — free";
    } else if (geminiKey) {
      this.#llm = new GeminiClient(geminiKey);
      this.#provider = "Gemini 2.0 Flash";
    } else {
      throw new Error(
        "No API key found.\n" +
          "  Set GROQ_API_KEY (recommended, free) or GEMINI_API_KEY in your .env file.\n" +
          "  Free Groq key: https://console.groq.com\n" +
          "  Free Gemini key: https://aistudio.google.com/app/apikey"
      );
    }
  }

  /** Which LLM provider is active */
  get provider() {
    return this.#provider;
  }

  /**
   * Full pipeline: parse → prompt → LLM → validate → return result.
   *
   * @param {string} filePath   Path to the document
   * @param {string} docType    One of: "resume" | "invoice" | "research"
   * @returns {Promise<ExtractionResult>}
   */
  async extract(filePath, docType) {
    // ── 1. Validate inputs ──────────────────────────────────────────────────
    if (!DOCUMENT_TYPES.includes(docType)) {
      throw new Error(
        `Unknown document type "${docType}". Valid options: ${DOCUMENT_TYPES.join(", ")}`
      );
    }

    const ext = path.extname(filePath).toLowerCase();
    const parser = PARSERS[ext];
    if (!parser) {
      throw new Error(
        `Unsupported file extension "${ext}". Supported: ${Object.keys(PARSERS).join(", ")}`
      );
    }

    // ── 2. Parse raw text ───────────────────────────────────────────────────
    const rawText = await parser(filePath);

    // Truncate to ~8000 chars to stay well within token limits
    const truncated = rawText.length > 8000 ? rawText.slice(0, 8000) + "\n[... truncated ...]" : rawText;

    // ── 3. Build prompt & call LLM ──────────────────────────────────────────
    const prompt = PROMPTS[docType](truncated);
    const raw = await this.#llm.generate(prompt);

    // ── 4. Validate output ──────────────────────────────────────────────────
    const validation = VALIDATORS[docType](raw);

    if (!validation.success) {
      // Retry once with a stricter prompt hint
      console.warn("⚠️  Validation failed, retrying with stricter prompt…");
      const retryPrompt = prompt + "\n\nIMPORTANT: Your previous response failed schema validation. Fix all issues and return ONLY valid JSON.";
      const retryRaw = await this.#llm.generate(retryPrompt);
      const retryValidation = VALIDATORS[docType](retryRaw);

      return {
        file: filePath,
        type: docType,
        rawText: rawText.slice(0, 200) + "…",
        extracted: retryValidation.success ? retryValidation.data : raw,
        validation: retryValidation,
      };
    }

    return {
      file: filePath,
      type: docType,
      rawText: rawText.slice(0, 200) + "…",
      extracted: validation.data,
      validation,
    };
  }

  /** Expose supported types for CLI help */
  static get supportedTypes() {
    return DOCUMENT_TYPES;
  }

  /** Expose supported extensions for CLI help */
  static get supportedExtensions() {
    return Object.keys(PARSERS);
  }
}

/**
 * @typedef {Object} ExtractionResult
 * @property {string} file         - Input file path
 * @property {string} type         - Document type
 * @property {string} rawText      - First 200 chars of extracted text
 * @property {object} extracted    - Structured JSON output
 * @property {{ success: boolean, errors?: string[] }} validation
 */
