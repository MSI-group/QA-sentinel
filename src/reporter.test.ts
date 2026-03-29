import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { generateReport } from "./reporter.js";
import type { ReviewResult } from "./reviewer.js";

const TEST_OUT_DIR = path.join(__dirname, "../.test-reports");

const mockResults: ReviewResult[] = [
  {
    page: "Home",
    viewport: "1280x720",
    score: 85,
    summary: "Good overall design with minor spacing issues",
    issues: [
      {
        severity: "warning",
        category: "Spacing",
        description: "Inconsistent padding in header",
        suggestion: "Use consistent 16px padding",
      },
    ],
    strengths: ["Clean typography", "Good color contrast"],
  },
  {
    page: "Home",
    viewport: "375x812",
    score: 72,
    summary: "Mobile layout needs improvement",
    issues: [
      {
        severity: "critical",
        category: "Layout",
        description: "Content overflow on small screens",
        suggestion: "Add responsive breakpoints",
      },
      {
        severity: "info",
        category: "Typography",
        description: "Font size could be larger for mobile",
        suggestion: "Increase body font to 16px on mobile",
      },
    ],
    strengths: ["Touch targets are appropriately sized"],
  },
];

describe("generateReport", () => {
  beforeEach(() => {
    fs.mkdirSync(TEST_OUT_DIR, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(TEST_OUT_DIR, { recursive: true, force: true });
  });

  it("should generate a markdown report", () => {
    const filePath = generateReport(mockResults, {
      format: "markdown",
      outDir: TEST_OUT_DIR,
    });

    expect(filePath).toMatch(/\.md$/);
    expect(fs.existsSync(filePath)).toBe(true);

    const content = fs.readFileSync(filePath, "utf-8");
    expect(content).toContain("QA Sentinel Design Review Report");
    expect(content).toContain("Home (1280x720)");
    expect(content).toContain("Home (375x812)");
    expect(content).toContain("85 / 100");
    expect(content).toContain("CRITICAL");
    expect(content).toContain("WARNING");
  });

  it("should generate an HTML report", () => {
    const filePath = generateReport(mockResults, {
      format: "html",
      outDir: TEST_OUT_DIR,
    });

    expect(filePath).toMatch(/\.html$/);
    expect(fs.existsSync(filePath)).toBe(true);

    const content = fs.readFileSync(filePath, "utf-8");
    expect(content).toContain("<!DOCTYPE html>");
    expect(content).toContain("QA Sentinel");
    expect(content).toContain("Home");
  });

  it("should generate a JSON report", () => {
    const filePath = generateReport(mockResults, {
      format: "json",
      outDir: TEST_OUT_DIR,
    });

    expect(filePath).toMatch(/\.json$/);
    expect(fs.existsSync(filePath)).toBe(true);

    const content = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    expect(content.averageScore).toBeCloseTo(78.5);
    expect(content.results).toHaveLength(2);
    expect(content.timestamp).toBeDefined();
  });

  it("should calculate correct average score", () => {
    const filePath = generateReport(mockResults, {
      format: "json",
      outDir: TEST_OUT_DIR,
    });

    const content = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    expect(content.averageScore).toBe((85 + 72) / 2);
  });
});
