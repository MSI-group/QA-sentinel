import fs from "node:fs";
import path from "node:path";
import type { ReviewResult } from "./reviewer.js";

export interface ReporterOptions {
  format: "markdown" | "html" | "json";
  outDir: string;
}

export function generateReport(
  results: ReviewResult[],
  options: ReporterOptions
): string {
  fs.mkdirSync(options.outDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  switch (options.format) {
    case "markdown":
      return generateMarkdown(results, options.outDir, timestamp);
    case "html":
      return generateHtml(results, options.outDir, timestamp);
    case "json":
      return generateJson(results, options.outDir, timestamp);
  }
}

function generateMarkdown(
  results: ReviewResult[],
  outDir: string,
  timestamp: string
): string {
  const avgScore =
    results.reduce((sum, r) => sum + r.score, 0) / results.length;

  let md = `# QA Sentinel Design Review Report\n\n`;
  md += `**Date:** ${new Date().toLocaleString()}\n`;
  md += `**Average Score:** ${avgScore.toFixed(1)} / 100\n\n`;
  md += `---\n\n`;

  for (const result of results) {
    md += `## ${result.page} (${result.viewport})\n\n`;
    md += `**Score:** ${result.score} / 100\n\n`;
    md += `**Summary:** ${result.summary}\n\n`;

    if (result.issues.length > 0) {
      md += `### Issues\n\n`;
      for (const issue of result.issues) {
        const icon =
          issue.severity === "critical"
            ? "!!!"
            : issue.severity === "warning"
              ? "!!"
              : "!";
        md += `- **[${icon} ${issue.severity.toUpperCase()}]** ${issue.category}: ${issue.description}\n`;
        md += `  - Suggestion: ${issue.suggestion}\n`;
      }
      md += `\n`;
    }

    if (result.strengths.length > 0) {
      md += `### Strengths\n\n`;
      for (const strength of result.strengths) {
        md += `- ${strength}\n`;
      }
      md += `\n`;
    }

    md += `---\n\n`;
  }

  const filePath = path.join(outDir, `report-${timestamp}.md`);
  fs.writeFileSync(filePath, md);
  return filePath;
}

function generateHtml(
  results: ReviewResult[],
  outDir: string,
  timestamp: string
): string {
  const avgScore =
    results.reduce((sum, r) => sum + r.score, 0) / results.length;

  const scoreColor = (score: number) =>
    score >= 80 ? "#22c55e" : score >= 60 ? "#eab308" : "#ef4444";

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>QA Sentinel Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f172a; color: #e2e8f0; padding: 2rem; }
    .container { max-width: 900px; margin: 0 auto; }
    h1 { font-size: 1.8rem; margin-bottom: 0.5rem; }
    .avg-score { font-size: 3rem; font-weight: bold; color: ${scoreColor(avgScore)}; }
    .card { background: #1e293b; border-radius: 12px; padding: 1.5rem; margin: 1rem 0; }
    .score-badge { display: inline-block; padding: 0.25rem 0.75rem; border-radius: 9999px; font-weight: bold; font-size: 0.875rem; }
    .issue { padding: 0.5rem 0; border-bottom: 1px solid #334155; }
    .issue:last-child { border-bottom: none; }
    .critical { color: #ef4444; }
    .warning { color: #eab308; }
    .info { color: #3b82f6; }
    .strength { color: #22c55e; }
  </style>
</head>
<body>
  <div class="container">
    <h1>QA Sentinel Design Review</h1>
    <p>${new Date().toLocaleString()}</p>
    <p class="avg-score">${avgScore.toFixed(1)}</p>
    <p>Average Score</p>
`;

  for (const result of results) {
    html += `
    <div class="card">
      <h2>${result.page} <span style="font-size:0.875rem;color:#94a3b8;">${result.viewport}</span></h2>
      <p><span class="score-badge" style="background:${scoreColor(result.score)}20;color:${scoreColor(result.score)}">${result.score}/100</span></p>
      <p style="margin:0.75rem 0;color:#94a3b8;">${result.summary}</p>
`;

    if (result.issues.length > 0) {
      html += `<h3 style="margin:1rem 0 0.5rem;">Issues</h3>`;
      for (const issue of result.issues) {
        html += `<div class="issue"><span class="${issue.severity}">[${issue.severity.toUpperCase()}]</span> <strong>${issue.category}</strong>: ${issue.description}<br><em style="color:#94a3b8;">Suggestion: ${issue.suggestion}</em></div>`;
      }
    }

    if (result.strengths.length > 0) {
      html += `<h3 style="margin:1rem 0 0.5rem;">Strengths</h3>`;
      for (const s of result.strengths) {
        html += `<p class="strength">+ ${s}</p>`;
      }
    }

    html += `</div>`;
  }

  html += `
  </div>
</body>
</html>`;

  const filePath = path.join(outDir, `report-${timestamp}.html`);
  fs.writeFileSync(filePath, html);
  return filePath;
}

function generateJson(
  results: ReviewResult[],
  outDir: string,
  timestamp: string
): string {
  const avgScore =
    results.reduce((sum, r) => sum + r.score, 0) / results.length;

  const report = {
    timestamp: new Date().toISOString(),
    averageScore: avgScore,
    results,
  };

  const filePath = path.join(outDir, `report-${timestamp}.json`);
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2));
  return filePath;
}
