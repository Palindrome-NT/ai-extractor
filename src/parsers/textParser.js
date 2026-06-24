import { readFileSync } from "fs";

/**
 * Read and normalize a plain-text file.
 * @param {string} filePath  Path to the .txt file
 * @returns {Promise<string>} Normalized text
 */
export async function parse(filePath) {
  const text = readFileSync(filePath, "utf-8");

  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized || normalized.length < 10) {
    throw new Error(`Text file appears empty: ${filePath}`);
  }

  return normalized;
}
