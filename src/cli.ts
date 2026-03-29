#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./loader.js";
import { captureScreenshots } from "./screenshot.js";
import { reviewScreenshots } from "./reviewer.js";
import { generateReport } from "./reporter.js";

const program = new Command();

program
  .name("qa-sentinel")
  .description("AI-powered design review & E2E testing framework")
  .version("0.1.0");

program
  .command("init")
  .description("Generate a qa-sentinel.config.ts in the current directory")
  .action(async () => {
    const configPath = path.join(process.cwd(), "qa-sentinel.config.ts");
    if (fs.existsSync(configPath)) {
      console.log(chalk.yellow("qa-sentinel.config.ts already exists."));
      return;
    }

    const template = `import type { QASentinelConfig } from "qa-sentinel";

const config: QASentinelConfig = {
  baseUrl: "http://localhost:3000",
  pages: [
    { path: "/", name: "Home" },
  ],
  ai: {
    model: "claude-sonnet-4-6",
    guidelines: [
      "Color consistency",
      "Responsive layout",
      "Accessibility (contrast, text size)",
    ],
  },
  screenshot: {
    viewports: [
      { width: 1280, height: 720 },
      { width: 375, height: 812 },
    ],
    fullPage: true,
  },
  reporter: {
    format: "markdown",
  },
};

export default config;
`;

    fs.writeFileSync(configPath, template);
    console.log(chalk.green("Created qa-sentinel.config.ts"));
  });

program
  .command("screenshot")
  .description("Capture screenshots of configured pages")
  .option("-c, --config <path>", "Path to config file")
  .action(async (opts) => {
    const config = await loadConfig(opts.config);
    console.log(
      chalk.blue(
        `Capturing screenshots for ${config.pages.length} pages x ${config.screenshot.viewports.length} viewports...`
      )
    );

    const results = await captureScreenshots(config);
    console.log(
      chalk.green(`Captured ${results.length} screenshots:`)
    );
    for (const r of results) {
      console.log(`  ${r.page.name} (${r.viewport.width}x${r.viewport.height}) -> ${r.filePath}`);
    }
  });

program
  .command("review")
  .description("Capture screenshots and run AI design review")
  .option("-c, --config <path>", "Path to config file")
  .action(async (opts) => {
    const config = await loadConfig(opts.config);

    console.log(chalk.blue("Capturing screenshots..."));
    const screenshots = await captureScreenshots(config);
    console.log(chalk.green(`Captured ${screenshots.length} screenshots.`));

    console.log(chalk.blue("Running AI design review..."));
    const reviews = await reviewScreenshots(screenshots, config.ai);

    const avgScore =
      reviews.reduce((sum, r) => sum + r.score, 0) / reviews.length;
    console.log(
      chalk.bold(
        `\nAverage Score: ${avgScore >= 80 ? chalk.green(avgScore.toFixed(1)) : avgScore >= 60 ? chalk.yellow(avgScore.toFixed(1)) : chalk.red(avgScore.toFixed(1))} / 100`
      )
    );

    const reportPath = generateReport(reviews, {
      format: config.reporter.format,
      outDir: config.reporter.outDir,
    });
    console.log(chalk.green(`\nReport saved to: ${reportPath}`));
  });

program
  .command("full")
  .description("Run full suite: screenshots + AI review + E2E")
  .option("-c, --config <path>", "Path to config file")
  .action(async (opts) => {
    const config = await loadConfig(opts.config);

    // Screenshots + AI Review
    console.log(chalk.blue("=== Screenshot & Design Review ==="));
    const screenshots = await captureScreenshots(config);
    console.log(chalk.green(`Captured ${screenshots.length} screenshots.`));

    const reviews = await reviewScreenshots(screenshots, config.ai);
    const avgScore =
      reviews.reduce((sum, r) => sum + r.score, 0) / reviews.length;
    console.log(
      chalk.bold(
        `Design Score: ${avgScore >= 80 ? chalk.green(avgScore.toFixed(1)) : avgScore >= 60 ? chalk.yellow(avgScore.toFixed(1)) : chalk.red(avgScore.toFixed(1))} / 100`
      )
    );

    const reportPath = generateReport(reviews, {
      format: config.reporter.format,
      outDir: config.reporter.outDir,
    });
    console.log(chalk.green(`Report: ${reportPath}`));

    // E2E placeholder
    console.log(chalk.blue("\n=== E2E Tests ==="));
    console.log(chalk.yellow("E2E test runner coming in R4."));
  });

program.parse();
