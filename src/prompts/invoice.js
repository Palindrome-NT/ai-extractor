/**
 * Builds the LLM prompt for invoice extraction.
 */
export function buildPrompt(text) {
  return `
You are a precise data extraction engine. Extract structured information from the invoice below.

RULES:
- Return ONLY valid JSON. No markdown, no explanations, no extra text.
- If a field is not found, use null.
- Do NOT infer or calculate totals — extract only values that appear in the text.
- Amounts should be numbers (float), not strings. Omit currency symbols.
- Dates should be in "YYYY-MM-DD" format if determinable, otherwise keep as-is.

OUTPUT SCHEMA:
{
  "invoice_number": "string | null",
  "invoice_date": "string | null",
  "due_date": "string | null",
  "currency": "string | null",
  "vendor": {
    "name": "string | null",
    "address": "string | null",
    "email": "string | null",
    "phone": "string | null",
    "tax_id": "string | null"
  },
  "client": {
    "name": "string | null",
    "address": "string | null",
    "email": "string | null"
  },
  "line_items": [
    {
      "description": "string",
      "quantity": "number | null",
      "unit_price": "number | null",
      "total": "number | null"
    }
  ],
  "subtotal": "number | null",
  "tax_rate": "number | null",
  "tax_amount": "number | null",
  "discount": "number | null",
  "total_amount": "number | null",
  "payment_method": "string | null",
  "bank_details": "string | null",
  "notes": "string | null"
}

INVOICE TEXT:
---
${text}
---
`.trim();
}
