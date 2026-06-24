import { readFileSync } from "fs";
import { parse as parseHTML } from "node-html-parser";

/**
 * Extract readable text from an HTML file or HTML string.
 * Removes scripts, styles, and navigation noise.
 * @param {string} filePath  Path to the .html file
 * @returns {Promise<string>} Clean plain text
 */
export async function parse(filePath) {
  const raw = readFileSync(filePath, "utf-8");
  const root = parseHTML(raw);

  // Remove noise elements
  ["script", "style", "nav", "footer", "noscript", "iframe"].forEach((tag) => {
    root.querySelectorAll(tag).forEach((el) => el.remove());
  });

  const text = root.innerText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text || text.length < 20) {
    throw new Error(`HTML file appears empty or unreadable: ${filePath}`);
  }

  return text;
}
