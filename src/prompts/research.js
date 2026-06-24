/**
 * Builds the LLM prompt for research paper extraction.
 */
export function buildPrompt(text) {
  return `
You are a precise data extraction engine. Extract structured metadata and content from the research paper below.

RULES:
- Return ONLY valid JSON. No markdown, no explanations, no extra text.
- If a field is not found, use null (strings) or [] (arrays).
- Do NOT fabricate author affiliations or DOIs not present in the text.
- Summarize the abstract concisely; do not copy verbatim unless short.
- Keywords should be actual keywords mentioned, not inferred.

OUTPUT SCHEMA:
{
  "title": "string | null",
  "authors": [
    {
      "name": "string",
      "affiliation": "string | null",
      "email": "string | null"
    }
  ],
  "abstract": "string | null",
  "keywords": ["string"],
  "publication_date": "string | null",
  "journal_or_conference": "string | null",
  "doi": "string | null",
  "volume": "string | null",
  "issue": "string | null",
  "pages": "string | null",
  "sections": [
    {
      "heading": "string",
      "summary": "string"
    }
  ],
  "methodology": "string | null",
  "results_summary": "string | null",
  "conclusion": "string | null",
  "references_count": "number | null",
  "funding": "string | null"
}

RESEARCH PAPER TEXT:
---
${text}
---
`.trim();
}
