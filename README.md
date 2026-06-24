# 🤖 AI Extractor

> **LLM-powered structured data extraction from unstructured documents**  
> Extracts clean, validated JSON from Resumes, Invoices, and Research Papers — from any PDF, HTML, or plain-text file.

---

## ✨ Features

| Feature | Detail |
|---|---|
| 📄 **File Formats** | `.pdf`, `.html`, `.htm`, `.txt`, `.md` |
| 📋 **Document Types** | Resume · Invoice · Research Paper |
| 🤖 **LLM** | Google Gemini 1.5 Flash (free tier) |
| ✅ **Validation** | Zod schema validation with auto-retry |
| 🔁 **Retry Logic** | Retries once on LLM/validation failure |
| 🎨 **CLI** | Colored, friendly terminal output |
| 🧪 **Tests** | Node.js built-in test runner (no extra deps) |

---

## 📁 Project Structure

```
ai-extractor/
├── src/
│   ├── llm/
│   │   └── gemini.js          ← Gemini API client with retry
│   ├── parsers/
│   │   ├── pdfParser.js       ← PDF → plain text
│   │   ├── htmlParser.js      ← HTML → plain text
│   │   └── textParser.js      ← Plain text normalization
│   ├── prompts/
│   │   ├── resume.js          ← Prompt for resumes
│   │   ├── invoice.js         ← Prompt for invoices
│   │   └── research.js        ← Prompt for research papers
│   ├── validators/
│   │   ├── resumeSchema.js    ← Zod schema: resume
│   │   ├── invoiceSchema.js   ← Zod schema: invoice
│   │   └── researchSchema.js  ← Zod schema: research paper
│   └── extractor.js           ← Core pipeline orchestrator
├── samples/
│   ├── sample_resume.txt
│   ├── sample_invoice.txt
│   └── sample_research.txt
├── tests/
│   └── extractor.test.js      ← Full test suite
├── cli.js                     ← CLI entry point
├── .env.example               ← Environment variable template
├── .gitignore
└── package.json
```

---

## 🚀 Quick Start

### Step 1 — Install dependencies

```bash
npm install
```

### Step 2 — Get your FREE Gemini API key

1. Go to **[https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)**
2. Sign in with your Google account (no credit card needed)
3. Click **"Create API Key"**
4. Copy the key

> **Free tier limits:** 15 requests/minute · 1 million tokens/day · Completely free, no billing required

### Step 3 — Configure environment

```bash
# Windows (PowerShell)
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

Open the `.env` file and paste your API key:

```env
GEMINI_API_KEY=AIzaSy...your_actual_key_here
```

### Step 4 — Run extraction

```bash
# Extract from a resume
node cli.js extract --file samples/sample_resume.txt --type resume

# Extract from an invoice
node cli.js extract --file samples/sample_invoice.txt --type invoice

# Extract from a research paper
node cli.js extract --file samples/sample_research.txt --type research

# Save output to a JSON file
node cli.js extract --file samples/sample_resume.txt --type resume --output output/resume.json
```

---

## 📖 CLI Reference

```
Usage: ai-extractor [command] [options]

Commands:
  extract [options]   Extract structured data from a document
  info                Show supported types and file formats

Options for extract:
  -f, --file <path>   Path to the input document (required)
  -t, --type <type>   Document type: resume | invoice | research (required)
  -o, --output <path> Save output JSON to a file (optional)
  -q, --quiet         Suppress banner and progress (optional)
  -V, --version       Show version
  -h, --help          Show help
```

### Examples

```bash
# Resume from PDF
node cli.js extract -f my_resume.pdf -t resume

# Invoice from HTML
node cli.js extract -f invoice.html -t invoice

# Research paper, save to file
node cli.js extract -f paper.txt -t research -o result.json

# Show supported formats
node cli.js info
```

---

## 🧪 Running Tests

The test suite uses **Node.js built-in test runner** — no extra packages needed.

```bash
npm test
```

Tests cover:
- ✅ Text, HTML, and PDF parsers (file reading, normalization, error handling)
- ✅ All three Zod validators (valid/invalid data, edge cases)
- ✅ Extractor error handling (unsupported type, unsupported extension)
- ✅ All three prompt builders
- ✅ 20+ individual test cases across 6 describe blocks

> Tests do **not** make real API calls — they mock the LLM layer to keep tests free and fast.

---

## 📤 Output Examples

### Resume Output

```json
{
  "name": "naman tiwari",
  "email": "naman.tiwari@email.com",
  "phone": "+91-98765-43210",
  "location": "Bengaluru, Karnataka, India",
  "skills": ["JavaScript", "TypeScript", "Python", "React.js", "Node.js", "AWS"],
  "experience": [
    {
      "company": "Infosys Ltd.",
      "role": "Senior Software Engineer",
      "start_date": "2022-01",
      "end_date": null,
      "description": "Architected microservices platform serving 2M+ daily users"
    }
  ],
  "education": [
    {
      "institution": "NIT Warangal",
      "degree": "B.Tech",
      "field": "Computer Science & Engineering",
      "start_date": "2016",
      "end_date": "2020",
      "gpa": "8.7/10"
    }
  ],
  "certifications": ["AWS Certified Solutions Architect", "Google Cloud Professional"]
}
```

### Invoice Output

```json
{
  "invoice_number": "INV-2024-00847",
  "invoice_date": "2024-11-15",
  "due_date": "2024-12-15",
  "currency": "INR",
  "vendor": { "name": "TechSolutions Private Limited", "email": "billing@techsolutions.in" },
  "client": { "name": "GlobalRetail Corp" },
  "total_amount": 512297,
  "tax_amount": 78147,
  "line_items": [
    { "description": "Custom ERP Software Development", "quantity": 120, "unit_price": 2500, "total": 300000 }
  ]
}
```

### Research Paper Output

```json
{
  "title": "Attention Is All You Need",
  "authors": [{ "name": "Ashish Vaswani", "affiliation": "Google Brain" }],
  "keywords": ["transformer", "self-attention", "neural machine translation"],
  "abstract": "We propose the Transformer, based solely on attention mechanisms…",
  "methodology": "Trained on WMT 2014 English-German dataset with Adam optimizer on 8 NVIDIA P100 GPUs",
  "results_summary": "BLEU score of 28.4 on EN-DE, 41.0 on EN-FR translation tasks",
  "references_count": 41
}
```

---

## 🛡️ Validation Layer

Every LLM response is validated with a **Zod schema** before being returned:

- ✅ Field types are enforced (arrays vs strings vs numbers)
- ✅ Required vs optional fields are checked
- ✅ If validation fails, the system **retries once** with a stricter prompt
- ✅ Validation status is shown in the CLI output
- ✅ Even on partial failure, the raw LLM output is returned (not discarded)

---

## 🔑 API Key Sources (All Free)

| Service | Free Tier | Link |
|---|---|---|
| **Google Gemini** ⭐ (used here) | 15 req/min, 1M tokens/day | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| Groq (Llama 3) | 30 req/min, 6000 tokens/min | [console.groq.com](https://console.groq.com) |
| Hugging Face Inference | Rate-limited free tier | [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) |

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `@google/generative-ai` | Gemini API SDK |
| `pdf-parse` | Extract text from PDF files |
| `node-html-parser` | Parse and clean HTML files |
| `dotenv` | Load `.env` environment variables |
| `commander` | CLI argument parsing |
| `chalk` | Colored terminal output |
| `zod` | Runtime schema validation |

---

## 🤝 Contributing

1. Fork the repo
2. Create your feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

ISC © 2024
