/**
 * Builds the LLM prompt for resume extraction.
 * Instructs the model to return ONLY valid JSON matching the schema.
 */
export function buildPrompt(text) {
  return `
You are a precise data extraction engine. Extract structured information from the resume below.

RULES:
- Return ONLY valid JSON. No markdown, no explanations, no extra text.
- If a field is not found, use null (string fields) or [] (array fields).
- Do NOT fabricate information that is not in the text.
- Skills must be actual skills mentioned, not inferred.
- Dates should be in "YYYY-MM" or "YYYY" format when possible.

OUTPUT SCHEMA:
{
  "name": "string | null",
  "email": "string | null",
  "phone": "string | null",
  "location": "string | null",
  "linkedin": "string | null",
  "github": "string | null",
  "summary": "string | null",
  "skills": ["string"],
  "experience": [
    {
      "company": "string",
      "role": "string",
      "start_date": "string | null",
      "end_date": "string | null",
      "description": "string | null"
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string | null",
      "field": "string | null",
      "start_date": "string | null",
      "end_date": "string | null",
      "gpa": "string | null"
    }
  ],
  "certifications": ["string"],
  "languages": ["string"],
  "projects": [
    {
      "name": "string",
      "description": "string | null",
      "technologies": ["string"]
    }
  ]
}

RESUME TEXT:
---
${text}
---
`.trim();
}
