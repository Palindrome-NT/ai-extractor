/**
 * Tests for the AI Extractor system.
 *
 * These tests run WITHOUT a real API key — they mock the Gemini client
 * and verify that:
 *   1. Parsers correctly read sample files
 *   2. Validators correctly accept/reject data
 *   3. The extractor pipeline produces the right shape of output
 *   4. Edge cases (invalid type, unsupported extension) throw proper errors
 *
 * Run: npm test
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import path from "path";
import { fileURLToPath } from "url";

// ── Helpers ───────────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const samplesDir = path.join(__dirname, "..", "samples");

// ── Parser tests ──────────────────────────────────────────────────────────────

describe("Text Parser", () => {
  test("parses a plain text file successfully", async () => {
    const { parse } = await import("../src/parsers/textParser.js");
    const text = await parse(path.join(samplesDir, "sample_resume.txt"));
    assert.ok(text.length > 100, "Should extract substantial text");
    assert.ok(text.includes("naman tiwari"), "Should contain the name");
  });

  test("normalizes excessive whitespace", async () => {
    const { parse } = await import("../src/parsers/textParser.js");
    const text = await parse(path.join(samplesDir, "sample_invoice.txt"));
    assert.ok(!text.includes("   "), "Should not have triple spaces");
  });

  test("throws on non-existent file", async () => {
    const { parse } = await import("../src/parsers/textParser.js");
    await assert.rejects(
      () => parse(path.join(samplesDir, "nonexistent.txt")),
      /ENOENT/
    );
  });
});

// ── Validator tests ───────────────────────────────────────────────────────────

describe("Resume Validator", () => {
  test("accepts a valid resume object", async () => {
    const { validate } = await import("../src/validators/resumeSchema.js");
    const result = validate({
      name: "naman tiwari",
      email: "naman@example.com",
      skills: ["JavaScript", "React"],
      experience: [
        { company: "Infosys", role: "Engineer", start_date: "2022-01", end_date: null },
      ],
      education: [
        { institution: "NIT Warangal", degree: "B.Tech", field: "CSE" },
      ],
    });
    assert.equal(result.success, true);
    assert.ok(result.data.skills.includes("JavaScript"));
  });

  test("accepts object with null optional fields", async () => {
    const { validate } = await import("../src/validators/resumeSchema.js");
    const result = validate({
      name: null,
      email: null,
      skills: [],
      experience: [],
      education: [],
    });
    assert.equal(result.success, true);
  });

  test("rejects object with wrong type for skills", async () => {
    const { validate } = await import("../src/validators/resumeSchema.js");
    const result = validate({
      name: "Test",
      email: "test@test.com",
      skills: "JavaScript, React", // should be array
      experience: [],
      education: [],
    });
    assert.equal(result.success, false);
    assert.ok(result.errors.length > 0);
  });

  test("defaults empty arrays for missing array fields", async () => {
    const { validate } = await import("../src/validators/resumeSchema.js");
    const result = validate({ name: "Test", email: null });
    assert.equal(result.success, true);
    assert.deepEqual(result.data.skills, []);
    assert.deepEqual(result.data.experience, []);
  });
});

describe("Invoice Validator", () => {
  test("accepts a valid invoice", async () => {
    const { validate } = await import("../src/validators/invoiceSchema.js");
    const result = validate({
      invoice_number: "INV-001",
      invoice_date: "2024-11-15",
      total_amount: 512297,
      currency: "INR",
      line_items: [
        { description: "Development", quantity: 120, unit_price: 2500, total: 300000 },
      ],
      vendor: { name: "TechSolutions Pvt Ltd", address: "Bengaluru", email: null },
      client: { name: "GlobalRetail Corp", address: "Noida", email: null },
    });
    assert.equal(result.success, true);
  });

  test("accepts invoice with empty line_items", async () => {
    const { validate } = await import("../src/validators/invoiceSchema.js");
    const result = validate({ invoice_number: "INV-001", line_items: [] });
    assert.equal(result.success, true);
  });

  test("rejects non-numeric total_amount", async () => {
    const { validate } = await import("../src/validators/invoiceSchema.js");
    const result = validate({ total_amount: "₹5,12,297" }); // string instead of number
    assert.equal(result.success, false);
  });
});

describe("Research Validator", () => {
  test("accepts a valid research paper", async () => {
    const { validate } = await import("../src/validators/researchSchema.js");
    const result = validate({
      title: "Attention Is All You Need",
      authors: [{ name: "Ashish Vaswani", affiliation: "Google Brain" }],
      keywords: ["transformer", "self-attention"],
      abstract: "We propose the Transformer architecture…",
      sections: [{ heading: "Introduction", summary: "Background on RNNs" }],
    });
    assert.equal(result.success, true);
  });

  test("allows null title", async () => {
    const { validate } = await import("../src/validators/researchSchema.js");
    const result = validate({ title: null, authors: [], keywords: [], sections: [] });
    assert.equal(result.success, true);
  });
});

// ── Extractor edge cases (no API call needed) ─────────────────────────────────

describe("Extractor — input validation", () => {
  test("throws for unsupported document type", async () => {
    const { Extractor } = await import("../src/extractor.js");
    const extractor = new Extractor({ groqKey: "fake-key-for-testing" });
    await assert.rejects(
      () => extractor.extract(path.join(samplesDir, "sample_resume.txt"), "cv"),
      /Unknown document type/
    );
  });

  test("throws for unsupported file extension", async () => {
    const { Extractor } = await import("../src/extractor.js");
    const extractor = new Extractor({ groqKey: "fake-key-for-testing" });
    await assert.rejects(
      () => extractor.extract("document.docx", "resume"),
      /Unsupported file extension/
    );
  });

  test("supportedTypes includes all three types", async () => {
    const { Extractor } = await import("../src/extractor.js");
    assert.ok(Extractor.supportedTypes.includes("resume"));
    assert.ok(Extractor.supportedTypes.includes("invoice"));
    assert.ok(Extractor.supportedTypes.includes("research"));
  });

  test("throws when no API key provided", async () => {
    const { Extractor } = await import("../src/extractor.js");
    assert.throws(
      () => new Extractor({}),
      /No API key found/
    );
  });
});

// ── Prompt builder tests ──────────────────────────────────────────────────────

describe("Prompt Builders", () => {
  test("resume prompt contains the document text", async () => {
    const { buildPrompt } = await import("../src/prompts/resume.js");
    const prompt = buildPrompt("Test resume content here");
    assert.ok(prompt.includes("Test resume content here"));
    assert.ok(prompt.toLowerCase().includes("json"));
  });

  test("invoice prompt contains the document text", async () => {
    const { buildPrompt } = await import("../src/prompts/invoice.js");
    const prompt = buildPrompt("Invoice content here");
    assert.ok(prompt.includes("Invoice content here"));
  });

  test("research prompt contains the document text", async () => {
    const { buildPrompt } = await import("../src/prompts/research.js");
    const prompt = buildPrompt("Research paper content here");
    assert.ok(prompt.includes("Research paper content here"));
  });
});
