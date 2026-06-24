#!/usr/bin/env node

import "dotenv/config";
import { writeFileSync } from "fs";
import path from "path";
import { Command } from "commander";
import chalk from "chalk";
import { Extractor } from "./src/extractor.js";

// ── Banner ────────────────────────────────────────────────────────────────────

function printBanner() {
  console.log(
    chalk.cyan.bold(`
╔══════════════════════════════════════════╗
║   🤖  AI Extractor  —  v1.0.0           ║
║   LLM-powered structured extraction     ║
╚══════════════════════════════════════════╝
`)
  );
}

// ── CLI ───────────────────────────────────────────────────────────────────────

const program = new Command();

program
  .name("ai-extractor")
  .description("Extract structured JSON from unstructured documents using Groq / Gemini AI")
  .version("1.0.0");

program
  .command("extract")
  .alias("e")
  .description("Extract structured data from a document")
  .requiredOption("-f, --file <path>", "Path to the input document (.pdf, .html, .txt)")
  .requiredOption(
    "-t, --type <type>",
    `Document type: ${Extractor.supportedTypes.join(" | ")}`
  )
  .option("-o, --output <path>", "Save output JSON to a file")
  .option("-q, --quiet", "Suppress banner and progress output")
  .action(async (opts) => {
    if (!opts.quiet) printBanner();

    // ── API key check — prefers Groq, falls back to Gemini ─────────────────
    const groqKey   = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    const groqOk   = groqKey   && groqKey   !== "your_groq_api_key_here";
    const geminiOk = geminiKey && geminiKey !== "your_gemini_api_key_here";

    if (!groqOk && !geminiOk) {
      console.error(
        chalk.red.bold("\n✖  No API key found!\n") +
          chalk.white("\n  Option A (Recommended — truly free, no billing):") +
          chalk.white("\n    1. Go to  ") + chalk.underline.cyan("https://console.groq.com") +
          chalk.white("\n    2. Sign up → API Keys → Create key") +
          chalk.white("\n    3. Add  ") + chalk.yellow("GROQ_API_KEY=your_key") + chalk.white("  to your .env\n") +
          chalk.white("\n  Option B (Gemini — may need billing enabled):") +
          chalk.white("\n    1. Go to  ") + chalk.underline.cyan("https://aistudio.google.com/app/apikey") +
          chalk.white("\n    2. Add  ") + chalk.yellow("GEMINI_API_KEY=your_key") + chalk.white("  to your .env\n")
      );
      process.exit(1);
    }

    const filePath = path.resolve(opts.file);
    const docType  = opts.type.toLowerCase();

    try {
      // Build extractor — Groq wins if both keys present
      const extractor = new Extractor({
        groqKey:   groqOk   ? groqKey   : undefined,
        geminiKey: !groqOk && geminiOk ? geminiKey : undefined,
      });

      if (!opts.quiet) {
        console.log(chalk.gray(`  📄 File : ${filePath}`));
        console.log(chalk.gray(`  📋 Type : ${docType}`));
        console.log(chalk.gray(`  🤖 LLM  : ${extractor.provider}\n`));
        process.stdout.write(chalk.yellow("⏳ Parsing document…"));
      }

      if (!opts.quiet) {
        process.stdout.write(chalk.green(" ✓\n"));
        process.stdout.write(chalk.yellow("⏳ Sending to LLM…"));
      }

      const result = await extractor.extract(filePath, docType);

      if (!opts.quiet) process.stdout.write(chalk.green(" ✓\n"));

      // ── Validation status ─────────────────────────────────────────────────
      if (!opts.quiet) {
        if (result.validation.success) {
          console.log(chalk.green("\n✅ Validation passed — output matches schema\n"));
        } else {
          console.log(chalk.yellow("\n⚠️  Validation warnings (output may be partial):"));
          result.validation.errors?.forEach((e) => console.log(chalk.yellow(`   • ${e}`)));
          console.log();
        }
      }

      const output = JSON.stringify(result.extracted, null, 2);

      // ── Print to stdout ───────────────────────────────────────────────────
      console.log(chalk.cyan.bold("── Extracted JSON ──────────────────────────────"));
      console.log(output);
      console.log(chalk.cyan.bold("────────────────────────────────────────────────\n"));

      // ── Save to file if requested ─────────────────────────────────────────
      if (opts.output) {
        const outPath = path.resolve(opts.output);
        writeFileSync(outPath, output, "utf-8");
        console.log(chalk.green(`💾 Saved to: ${outPath}`));
      }
    } catch (err) {
      console.error(chalk.red(`\n✖  Error: ${err.message}`));
      process.exit(1);
    }
  });

// ── Info command ──────────────────────────────────────────────────────────────

program
  .command("info")
  .description("Show supported document types, file formats, and API key sources")
  .action(() => {
    printBanner();
    console.log(chalk.bold("📋 Supported document types:"));
    Extractor.supportedTypes.forEach((t) => console.log(chalk.cyan(`   • ${t}`)));
    console.log();

    console.log(chalk.bold("📁 Supported file formats:"));
    Extractor.supportedExtensions.forEach((e) => console.log(chalk.cyan(`   • ${e}`)));
    console.log();

    console.log(chalk.bold("🔑 Free API Keys:"));
    console.log(
      chalk.green("   ⭐ Groq (Recommended) ") +
        chalk.underline.cyan("https://console.groq.com") +
        chalk.gray("  — 30 req/min · Llama 3 · No credit card")
    );
    console.log(
      chalk.white("   Gemini              ") +
        chalk.underline.cyan("https://aistudio.google.com/app/apikey") +
        chalk.gray("  — may need billing")
    );
    console.log();

    // Show which key is currently active
    const groqOk = process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "your_groq_api_key_here";
    const geminiOk = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here";
    console.log(chalk.bold("🟢 Active configuration:"));
    console.log(chalk.white(`   GROQ_API_KEY   : ${groqOk   ? chalk.green("set ✓") : chalk.red("not set")}`));
    console.log(chalk.white(`   GEMINI_API_KEY : ${geminiOk ? chalk.green("set ✓") : chalk.red("not set")}`));
    if (groqOk)        console.log(chalk.green("\n   → Will use: Groq (Llama 3.3 70B)"));
    else if (geminiOk) console.log(chalk.yellow("\n   → Will use: Gemini 2.0 Flash"));
    else               console.log(chalk.red("\n   → No key set — extraction will fail"));
    console.log();
  });

// Default: show help if no command given
if (process.argv.length <= 2) {
  printBanner();
  program.help();
}

program.parse(process.argv);
