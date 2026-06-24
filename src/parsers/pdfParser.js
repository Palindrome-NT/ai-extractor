import { createRequire } from "module";
import { readFileSync } from "fs";

// pdf-parse uses require internally, so we bridge it via createRequire
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

/**
 * Extract plain text from a PDF file.
 * @param {string} filePath  Absolute or relative path to the .pdf file
 * @returns {Promise<string>} Raw text content
 */
export async function parse(filePath) {
  const buffer = readFileSync(filePath);
  const data = await pdfParse(buffer);

  if (!data.text || data.text.trim().length === 0) {
    throw new Error(`Could not extract any text from PDF: ${filePath}`);
  }

  // Normalize excessive whitespace while preserving paragraph breaks
  return data.text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
